// WordWise Groq-Powered Server-Side Prediction Engine

export type Model = "ngram" | "lstm" | "transformer" | "groq";

export type Suggestion = {
  text: string;
  confidence?: number;
};

export type PredictInput = {
  text: string;
  mode?: string;
  tone?: string;
  model?: Model;
  n?: number;
  accepted?: string[];
  dismissed?: string[];
};

/**
 * Normalize suggestion string for comparison: lowercase, trim, remove trailing punctuation
 */
export function normalizeSuggestion(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[.,!?;:"'—-]+$/g, "")
    .trim();
}

/**
 * Truncate history items after the full stop '.' that completes the accepted sentence.
 * Ensures saved history entries show only the exact completed sentence ending at '.',
 * and never include or append any subsequent predicted words.
 */
export function truncateHistoryText(
  promptText: string,
  suggestionText: string
): { prompt_text: string; selected_suggestion: string } {
  const prompt = (promptText || "").trim();
  const suggestion = (suggestionText || "").trim();

  // If prompt itself ends with a sentence-ending punctuation ('.', '!', '?'), the sentence is complete.
  // Any subsequent predicted words in suggestionText must be discarded!
  if (/[.!?]\s*$/.test(prompt)) {
    return {
      prompt_text: prompt,
      selected_suggestion: "",
    };
  }

  // If suggestion contains a full stop '.', truncate suggestion right at that '.'
  // and discard any subsequent predicted words after the full stop.
  if (suggestion) {
    const dotIndex = suggestion.indexOf(".");
    if (dotIndex !== -1) {
      return {
        prompt_text: prompt,
        selected_suggestion: suggestion.substring(0, dotIndex + 1),
      };
    }
  }

  return { prompt_text: prompt, selected_suggestion: suggestion };
}



/**
 * Check if candidate contains adjacent repeated words (e.g. "quietly quietly", "really really")
 */
function isRepetitiveText(cand: string): boolean {
  const words = cand.toLowerCase().split(/\s+/);
  for (let i = 0; i < words.length - 1; i++) {
    if (words[i] === words[i + 1]) return true;
  }
  return false;
}

/**
 * Check if candidate introduces corporate jargon/filler when the user's full text is not about business/projects
 */
function isUnrelatedCorporateFiller(cand: string, fullTextLower: string): boolean {
  const corporateFillers = [
    "to improve results",
    "for the upcoming project",
    "with great clarity",
    "in the near future",
    "a key success factor",
    "revenue increased this quarter",
    "strategic partnership",
    "new operational phase"
  ];
  const candNorm = normalizeSuggestion(cand);
  const isFiller = corporateFillers.some((f) => candNorm.includes(f));
  if (!isFiller) return false;

  const businessKeywords = ["project", "quarter", "revenue", "business", "company", "strategy", "metrics", "kpi", "proposal", "client"];
  const isBusinessContext = businessKeywords.some((k) => fullTextLower.includes(k));
  return !isBusinessContext;
}

/**
 * Filter and deduplicate candidates against existing sentence, tail tokens, and accepted/dismissed lists.
 * Enforces strict full-context coherence and length rules.
 */
function filterCandidates(
  candidates: Suggestion[],
  rawText: string,
  accepted: string[] = [],
  dismissed: string[] = []
): Suggestion[] {
  const cleanText = rawText.trimEnd();
  const textLower = cleanText.toLowerCase();

  // Tokenize the tail words of the user's current sentence for duplicate checks
  const tailTokens = new Set(
    cleanText
      .toLowerCase()
      .match(/[a-z0-9']+/g)
      ?.slice(-10) || []
  );

  // Normalize excluded sets
  const excludedNormalized = new Set([
    ...accepted.map(normalizeSuggestion),
    ...dismissed.map(normalizeSuggestion),
  ]);

  const result: Suggestion[] = [];
  const seenNormalized = new Set<string>();

  for (const cand of candidates) {
    if (!cand || typeof cand.text !== "string") continue;

    let rawCand = cand.text.trim();
    if (!rawCand) continue;

    // Strip internal/surrounding quotes if outputted by JSON string
    if ((rawCand.startsWith('"') && rawCand.endsWith('"')) || (rawCand.startsWith("'") && rawCand.endsWith("'"))) {
      rawCand = rawCand.slice(1, -1).trim();
    }

    const norm = normalizeSuggestion(rawCand);
    if (!norm) continue;

    // 1. Exclude if already in accepted/dismissed
    if (excludedNormalized.has(norm)) continue;

    // 2. Exclude exact duplicates in this batch
    if (seenNormalized.has(norm)) continue;

    // 3. Exclude internal repeated words (e.g., "really really", "quietly quietly")
    if (isRepetitiveText(rawCand)) continue;

    // 4. Strict length constraint: 1 word OR short phrase of 2-7 words (max 7 words)
    const wordCount = rawCand.split(/\s+/).length;
    if (wordCount < 1 || wordCount > 7) continue;

    // 5. Exclude full sentence rewrites or candidates ending with sentence terminators if too long
    if (rawCand.includes("\n") || rawCand.length > 60) continue;

    // 6. Exclude if continuation duplicates the immediate ending of the user's text
    if (textLower.endsWith(norm)) continue;

    // 7. Exclude if single word candidate is already in immediate sentence tail
    if (wordCount === 1 && tailTokens.has(norm)) continue;

    // 8. Full-Context Semantic Coherence Check: reject out-of-context corporate filler
    if (isUnrelatedCorporateFiller(rawCand, textLower)) continue;

    seenNormalized.add(norm);
    result.push({
      text: rawCand,
      confidence: typeof cand.confidence === "number" && cand.confidence > 0 ? cand.confidence : undefined,
    });
  }

  return result;
}

// Active Groq models in order of priority
const GROQ_MODELS = [
  "qwen/qwen3.8-27b",
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b"
];

/**
 * Primary server-side prediction function calling Groq API with full-context prompt engineering
 */
export async function predictServer({
  text,
  mode = "creative",
  tone = "friendly",
  model = "groq",
  n = 4,
  accepted = [],
  dismissed = [],
}: PredictInput): Promise<Suggestion[]> {
  if (!text || !text.trim() || /[.!?]\s*$/.test(text.trim())) {
    return [];
  }

  const groqApiKey = process.env.GROQ_API_KEY;

  // If Groq API key is present, invoke Groq model
  if (groqApiKey) {
    const systemPrompt = `You are an expert AI sentence prediction engine for an interactive writing studio.

CRITICAL FULL-CONTEXT PREDICTION RULES:
1. FULL-CONTEXT UNDERSTANDING: Read and comprehend the user's COMPLETE text (all paragraphs, previous sentences, subject, topic, tense, grammar, writing mode, and tone). Do NOT base the prediction only on the last few words.
2. FULL-CONTEXT VALIDATION: Every candidate MUST form a 100% natural, grammatically correct, and logically coherent text when appended to the user's COMPLETE text. Check subject-verb agreement, tense consistency, and semantic flow.
3. PREDICTION LENGTH: Return ONLY one next word OR a short phrase of 2 to 7 words. NEVER generate a complete sentence, and NEVER rewrite the user's text.
4. STRICT EXCLUSIONS:
   - Reject any suggestion that changes the topic without a logical reason.
   - Reject corporate or project management filler (e.g. "improve results for the upcoming project") when the text is about music, weather, leisure, personal thoughts, etc.
   - Reject candidates that repeat ideas already expressed.
5. OUTPUT FORMAT: Respond ONLY with valid JSON containing a "suggestions" array with 4 high-quality candidates:
{
  "suggestions": [
    { "text": "and a cup of tea", "confidence": 0.95 },
    { "text": "on the couch", "confidence": 0.88 },
    { "text": "by the open window", "confidence": 0.82 },
    { "text": "with my cat", "confidence": 0.78 }
  ]
}`;

    const exclusionsList = [...accepted, ...dismissed]
      .map(normalizeSuggestion)
      .filter(Boolean);

    const userContent = `Read the COMPLETE text below and predict the next 4 natural continuations (1 word or 2-7 words each) that make the ENTIRE resulting text coherent:

FULL TEXT: "${text}"
Writing Mode: ${mode}
Tone: ${tone}
${exclusionsList.length > 0 ? `Excluded continuations: ${JSON.stringify(exclusionsList)}` : ""}`;

    for (const modelName of GROQ_MODELS) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000); // 4s timeout per model

        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${groqApiKey}`,
          },
          body: JSON.stringify({
            model: modelName,
            temperature: 0.2,
            max_tokens: 500,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userContent },
            ],
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.ok) {
          const data = await response.json();
          const content = data.choices?.[0]?.message?.content;
          if (content) {
            // Extract JSON object if wrapped in code blocks
            const jsonString = content.replace(/```json\n?|\n?```/g, "").trim();
            const parsed = JSON.parse(jsonString);
            if (Array.isArray(parsed.suggestions)) {
              const filtered = filterCandidates(parsed.suggestions, text, accepted, dismissed);
              if (filtered.length > 0) {
                return filtered.slice(0, n);
              }
            }
          }
        }
      } catch (err) {
        console.warn(`Groq API model ${modelName} request failed:`, err);
      }
    }
  }

  // Local Rule-Based Fallback Engine (used if Groq API key is missing or requests fail)
  return predictFallbackLocal({ text, mode, tone, model, n, accepted, dismissed });
}

/**
 * Context-aware local fallback prediction engine (used when API key is missing or offline)
 */
function predictFallbackLocal({
  text,
  mode = "casual",
  tone = "friendly",
  model = "groq",
  n = 4,
  accepted = [],
  dismissed = [],
}: PredictInput): Suggestion[] {
  const cleanText = text.trimEnd();
  const rawLower = cleanText.toLowerCase();

  const candidates: Suggestion[] = [];

  // Detect primary context/topic from full text
  const isWeatherContext = /(?:weather|rain|rainy|sun|sunny|forecast|storm|snow|cold|hot|umbrella|coat|temperature)/i.test(rawLower);
  const isLeisureContext = /(?:jazz|music|relaxing|coffee|tea|couch|window|friend|lounge|afternoon|reading|book|watching|listening|spending)/i.test(rawLower);
  const isWorkContext = /(?:project|meeting|quarter|revenue|client|proposal|strategy|metrics|kpi|deadline|report|initiative)/i.test(rawLower);
  const isAcademicContext = /(?:research|paper|study|data|model|findings|hypothesis|analysis|empirical|experiment)/i.test(rawLower);
  const isFoodContext = /(?:cooked|dinner|meal|recipe|ingredients|food|kitchen|eating|feast|restaurant)/i.test(rawLower);

  // Match ending syntactic structures
  if (/(?:going to|want to|need to|plan to|hoping to|ready to|have to|trying to|able to|set to|intend to|supposed to|should)$/i.test(cleanText)) {
    if (isWeatherContext) {
      candidates.push(
        { text: "carry an umbrella", confidence: 0.94 },
        { text: "take my raincoat", confidence: 0.90 },
        { text: "plan to stay indoors", confidence: 0.86 },
        { text: "dress warmly today", confidence: 0.82 }
      );
    } else if (isLeisureContext) {
      candidates.push(
        { text: "take a short break", confidence: 0.92 },
        { text: "make a warm cup of tea", confidence: 0.88 },
        { text: "sit back and relax", confidence: 0.84 },
        { text: "read a few pages", confidence: 0.80 }
      );
    } else if (isWorkContext) {
      candidates.push(
        { text: "check the project schedule", confidence: 0.91 },
        { text: "review the latest draft", confidence: 0.87 },
        { text: "send a quick update", confidence: 0.83 },
        { text: "prepare for the meeting", confidence: 0.79 }
      );
    } else {
      candidates.push(
        { text: "take a quick break", confidence: 0.90 },
        { text: "get started right away", confidence: 0.85 },
        { text: "keep things simple", confidence: 0.81 },
        { text: "check back later", confidence: 0.77 }
      );
    }
  } else if (/(?:turning|turned|turning into|turned into|became)$/i.test(cleanText)) {
    if (mode === "creative" || isLeisureContext) {
      candidates.push(
        { text: "a deep shade of orange", confidence: 0.89 },
        { text: "soft shades of purple", confidence: 0.86 },
        { text: "a warm golden glow", confidence: 0.82 },
        { text: "a darker shade of blue", confidence: 0.78 }
      );
    } else {
      candidates.push(
        { text: "a significant milestone", confidence: 0.85 },
        { text: "a major breakthrough", confidence: 0.81 },
        { text: "an important focus point", confidence: 0.77 }
      );
    }
  } else if (/(?:listening to|listening to some|enjoying|enjoying some|watching)$/i.test(cleanText)) {
    candidates.push(
      { text: "soft jazz music", confidence: 0.93 },
      { text: "and sipping warm coffee", confidence: 0.89 },
      { text: "the quiet evening", confidence: 0.85 },
      { text: "by the window", confidence: 0.81 }
    );
  } else if (/(?:i am|i'm|we are|we're|they are|they're|he is|she is|you are|you're)$/i.test(cleanText)) {
    if (isLeisureContext) {
      candidates.push(
        { text: "just taking it easy", confidence: 0.92 },
        { text: "enjoying a peaceful day", confidence: 0.88 },
        { text: "relaxing at home", confidence: 0.84 },
        { text: "looking forward to the weekend", confidence: 0.80 }
      );
    } else {
      candidates.push(
        { text: "currently working on this", confidence: 0.90 },
        { text: "looking forward to this", confidence: 0.86 },
        { text: "excited to get started", confidence: 0.82 },
        { text: "ready for the next step", confidence: 0.78 }
      );
    }
  } else if (isFoodContext) {
    candidates.push(
      { text: "with fresh ingredients", confidence: 0.90 },
      { text: "for the whole family", confidence: 0.86 },
      { text: "at our favorite spot", confidence: 0.83 }
    );
  } else if (isAcademicContext) {
    candidates.push(
      { text: "demonstrate consistent performance", confidence: 0.91 },
      { text: "warrant further investigation", confidence: 0.88 },
      { text: "support the initial hypothesis", confidence: 0.85 }
    );
  } else {
    // Dynamic syntactic fallback based on last word
    const tokens = rawLower.match(/[a-z0-9']+/g) || [];
    const lastWord = tokens[tokens.length - 1] || "";

    if (["to"].includes(lastWord)) {
      if (isLeisureContext) {
        candidates.push(
          { text: "the quiet park", confidence: 0.88 },
          { text: "my favorite coffee shop", confidence: 0.84 },
          { text: "unwind after a long day", confidence: 0.80 }
        );
      } else {
        candidates.push(
          { text: "the main office", confidence: 0.88 },
          { text: "make a final decision", confidence: 0.84 },
          { text: "learn more about it", confidence: 0.80 }
        );
      }
    } else if (["a", "an", "the", "my", "our", "your", "their", "his", "her"].includes(lastWord)) {
      if (isLeisureContext) {
        candidates.push(
          { text: "peaceful afternoon", confidence: 0.87 },
          { text: "warm cup of tea", confidence: 0.83 },
          { text: "quiet moment", confidence: 0.79 }
        );
      } else {
        candidates.push(
          { text: "great opportunity", confidence: 0.85 },
          { text: "new perspective", confidence: 0.81 },
          { text: "detailed overview", confidence: 0.77 }
        );
      }
    } else if (["in", "at", "on", "for", "with", "about", "by", "from"].includes(lastWord)) {
      if (isLeisureContext) {
        candidates.push(
          { text: "a cup of coffee", confidence: 0.88 },
          { text: "the quiet living room", confidence: 0.84 },
          { text: "my close friends", confidence: 0.80 }
        );
      } else {
        candidates.push(
          { text: "the upcoming week", confidence: 0.83 },
          { text: "great enthusiasm", confidence: 0.79 },
          { text: "the current progress", confidence: 0.75 }
        );
      }
    } else {
      if (isLeisureContext) {
        candidates.push(
          { text: "and enjoying the afternoon", confidence: 0.88 },
          { text: "with a warm drink", confidence: 0.84 },
          { text: "on the cozy couch", confidence: 0.80 },
          { text: "by the window", confidence: 0.76 }
        );
      } else if (isWeatherContext) {
        candidates.push(
          { text: "before the rain starts", confidence: 0.89 },
          { text: "to stay dry", confidence: 0.85 },
          { text: "for the rest of the day", confidence: 0.81 }
        );
      } else {
        candidates.push(
          { text: "and seeing how it goes", confidence: 0.82 },
          { text: "throughout the afternoon", confidence: 0.78 },
          { text: "with positive results", confidence: 0.74 }
        );
      }
    }
  }

  const filtered = filterCandidates(candidates, text, accepted, dismissed);
  return filtered.slice(0, n);
}

// Synchronous wrapper for fallback compatibility
export function predict(input: PredictInput): Suggestion[] {
  return predictFallbackLocal(input);
}

