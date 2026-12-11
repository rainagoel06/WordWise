import "./globals.css";
import { Fraunces, Instrument_Sans } from "next/font/google";
const serif = Fraunces({ subsets: ["latin"], variable: "--serif", fallback: ["Georgia", "serif"] });
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--sans", fallback: ["system-ui", "sans-serif"] });
export const metadata = { title: "WordWise", description: "Intelligent sentence autocomplete. The model suggests. You decide." };
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body className="bg-obsidian text-warm antialiased min-h-screen">{children}</body>
    </html>
  );
}
