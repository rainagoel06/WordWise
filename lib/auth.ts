import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import crypto from "crypto";
import db from "./db";

export const SESSION_COOKIE_NAME = "sf_session";
const JWT_SECRET_KEY = process.env.JWT_SECRET || "wordwise-secure-jwt-secret-key-2026-very-secret";
const key = new TextEncoder().encode(JWT_SECRET_KEY);

export type User = {
  id: string;
  email: string;
  password_hash: string | null;
  name: string;
  image: string | null;
  email_verified: number;
  provider: string;
  created_at: number;
  updated_at: number;
};

export type PublicUser = {
  id: string;
  email: string;
  name: string;
  image: string | null;
  email_verified: boolean;
  provider: string;
  created_at: number;
};

export type UserSettings = {
  user_id: string;
  default_mode: string;
  default_tone: string;
  auto_suggest: boolean;
  privacy_mode: boolean;
  updated_at: number;
};

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    image: user.image,
    email_verified: Boolean(user.email_verified),
    provider: user.provider,
    created_at: user.created_at,
  };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSessionJwt(payload: { userId: string; email: string; sessionId: string }): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(key);
}

export async function verifySessionJwt(token: string): Promise<{ userId: string; email: string; sessionId: string } | null> {
  try {
    const { payload } = await jwtVerify(token, key);
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      sessionId: String(payload.sessionId),
    };
  } catch {
    return null;
  }
}

export function findUserByEmail(email: string): User | null {
  const row = db.prepare("SELECT * FROM users WHERE LOWER(email) = LOWER(?)").get(email) as User | undefined;
  return row ?? null;
}

export function findUserById(id: string): User | null {
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id) as User | undefined;
  return row ?? null;
}

export async function createUser(data: { email: string; password?: string; name: string; provider?: string }): Promise<User> {
  const existing = findUserByEmail(data.email);
  if (existing) {
    throw new Error("An account with this email already exists.");
  }

  const id = crypto.randomUUID();
  const now = Date.now();
  const passwordHash = data.password ? await hashPassword(data.password) : null;
  const provider = data.provider || "email";
  const emailVerified = provider === "google" ? 1 : 0;

  db.prepare(`
    INSERT INTO users (id, email, password_hash, name, image, email_verified, provider, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, data.email.toLowerCase(), passwordHash, data.name, null, emailVerified, provider, now, now);

  // Initialize default user settings
  db.prepare(`
    INSERT INTO user_settings (user_id, default_mode, default_tone, auto_suggest, privacy_mode, updated_at)
    VALUES (?, 'creative', 'friendly', 1, 1, ?)
  `).run(id, now);

  const newUser = findUserById(id);
  if (!newUser) throw new Error("Failed to create user record.");
  return newUser;
}

export async function createSession(userId: string): Promise<{ token: string; expiresAt: number }> {
  const sessionId = crypto.randomUUID();
  const now = Date.now();
  const expiresAt = now + 7 * 24 * 60 * 60 * 1000; // 7 days

  const user = findUserById(userId);
  if (!user) throw new Error("User not found");

  const token = await createSessionJwt({ userId, email: user.email, sessionId });

  db.prepare(`
    INSERT INTO sessions (id, user_id, token, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(sessionId, userId, token, expiresAt, now);

  return { token, expiresAt };
}

export async function getSessionUser(token: string): Promise<User | null> {
  if (!token) return null;
  const payload = await verifySessionJwt(token);
  if (!payload) return null;

  const session = db.prepare("SELECT * FROM sessions WHERE token = ? AND expires_at > ?").get(token, Date.now()) as { user_id: string } | undefined;
  if (!session) return null;

  return findUserById(session.user_id);
}

export function invalidateSession(token: string): void {
  if (!token) return;
  db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

export function invalidateAllUserSessions(userId: string): void {
  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
}

export function createVerificationToken(userId: string, email: string): string {
  const id = crypto.randomUUID();
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

  db.prepare("DELETE FROM verification_tokens WHERE user_id = ?").run(userId);
  db.prepare(`
    INSERT INTO verification_tokens (id, user_id, email, token, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, userId, email.toLowerCase(), token, expiresAt, Date.now());

  return token;
}

export function verifyEmailToken(token: string): boolean {
  const row = db.prepare("SELECT * FROM verification_tokens WHERE token = ? AND expires_at > ?").get(token, Date.now()) as { user_id: string } | undefined;
  if (!row) return false;

  db.prepare("UPDATE users SET email_verified = 1, updated_at = ? WHERE id = ?").run(Date.now(), row.user_id);
  db.prepare("DELETE FROM verification_tokens WHERE token = ?").run(token);
  return true;
}

export function createPasswordResetToken(email: string): { token: string; user: User } | null {
  const user = findUserByEmail(email);
  if (!user) return null;

  const id = crypto.randomUUID();
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = Date.now() + 1 * 60 * 60 * 1000; // 1 hour

  db.prepare("DELETE FROM password_reset_tokens WHERE user_id = ?").run(user.id);
  db.prepare(`
    INSERT INTO password_reset_tokens (id, user_id, token, expires_at, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, user.id, token, expiresAt, Date.now());

  return { token, user };
}

export async function resetPasswordWithToken(token: string, newPassword: string): Promise<boolean> {
  const row = db.prepare("SELECT * FROM password_reset_tokens WHERE token = ? AND expires_at > ?").get(token, Date.now()) as { user_id: string } | undefined;
  if (!row) return false;

  const passwordHash = await hashPassword(newPassword);
  const now = Date.now();

  db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(passwordHash, now, row.user_id);
  db.prepare("DELETE FROM password_reset_tokens WHERE token = ?").run(token);
  invalidateAllUserSessions(row.user_id);
  return true;
}

export async function handleGoogleAuth(data: { email: string; name: string; image?: string }): Promise<User> {
  const existing = findUserByEmail(data.email);
  if (existing) {
    if (data.image && existing.image !== data.image) {
      db.prepare("UPDATE users SET image = ?, updated_at = ? WHERE id = ?").run(data.image, Date.now(), existing.id);
    }
    return findUserById(existing.id)!;
  }

  const id = crypto.randomUUID();
  const now = Date.now();

  db.prepare(`
    INSERT INTO users (id, email, password_hash, name, image, email_verified, provider, created_at, updated_at)
    VALUES (?, ?, NULL, ?, ?, 1, 'google', ?, ?)
  `).run(id, data.email.toLowerCase(), data.name, data.image || null, now, now);

  db.prepare(`
    INSERT INTO user_settings (user_id, default_mode, default_tone, auto_suggest, privacy_mode, updated_at)
    VALUES (?, 'creative', 'friendly', 1, 1, ?)
  `).run(id, now);

  return findUserById(id)!;
}

export function updateUserProfile(userId: string, data: { name?: string; image?: string }): User {
  const user = findUserById(userId);
  if (!user) throw new Error("User not found");

  const name = data.name ?? user.name;
  const image = data.image !== undefined ? data.image : user.image;

  db.prepare("UPDATE users SET name = ?, image = ?, updated_at = ? WHERE id = ?").run(name, image, Date.now(), userId);
  return findUserById(userId)!;
}

export async function changeUserPassword(userId: string, currentPass: string, newPass: string): Promise<void> {
  const user = findUserById(userId);
  if (!user) throw new Error("User not found");

  if (!user.password_hash) {
    throw new Error("Google accounts do not have a local password. Reset password or sign in with Google.");
  }

  const matches = await comparePassword(currentPass, user.password_hash);
  if (!matches) {
    throw new Error("Current password is incorrect.");
  }

  const newHash = await hashPassword(newPass);
  db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?").run(newHash, Date.now(), userId);
}

export function getUserSettings(userId: string): UserSettings {
  let settings = db.prepare("SELECT * FROM user_settings WHERE user_id = ?").get(userId) as {
    user_id: string;
    default_mode: string;
    default_tone: string;
    auto_suggest: number;
    privacy_mode: number;
    updated_at: number;
  } | undefined;

  if (!settings) {
    const now = Date.now();
    db.prepare(`
      INSERT INTO user_settings (user_id, default_mode, default_tone, auto_suggest, privacy_mode, updated_at)
      VALUES (?, 'creative', 'friendly', 1, 1, ?)
    `).run(userId, now);
    return {
      user_id: userId,
      default_mode: "creative",
      default_tone: "friendly",
      auto_suggest: true,
      privacy_mode: true,
      updated_at: now,
    };
  }

  return {
    user_id: settings.user_id,
    default_mode: settings.default_mode,
    default_tone: settings.default_tone,
    auto_suggest: Boolean(settings.auto_suggest),
    privacy_mode: Boolean(settings.privacy_mode),
    updated_at: settings.updated_at,
  };
}

export function updateUserSettings(userId: string, data: Partial<{ default_mode: string; default_tone: string; auto_suggest: boolean; privacy_mode: boolean }>): UserSettings {
  const current = getUserSettings(userId);
  const mode = data.default_mode ?? current.default_mode;
  const tone = data.default_tone ?? current.default_tone;
  const autoSuggest = data.auto_suggest !== undefined ? (data.auto_suggest ? 1 : 0) : (current.auto_suggest ? 1 : 0);
  const privacyMode = data.privacy_mode !== undefined ? (data.privacy_mode ? 1 : 0) : (current.privacy_mode ? 1 : 0);
  const now = Date.now();

  db.prepare(`
    UPDATE user_settings
    SET default_mode = ?, default_tone = ?, auto_suggest = ?, privacy_mode = ?, updated_at = ?
    WHERE user_id = ?
  `).run(mode, tone, autoSuggest, privacyMode, now, userId);

  return getUserSettings(userId);
}
