import { argon2, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const deriveArgon2 = promisify(argon2);

// OWASP Password Storage Cheat Sheet minimum for Argon2id: 19 MiB, 2 passes, 1 lane.
const ARGON2_MEMORY_KIB = 19_456;
const ARGON2_PASSES = 2;
const ARGON2_PARALLELISM = 1;
const SALT_BYTES = 16;
const PASSWORD_HASH_BYTES = 32;

// Ceilings for parameters read back from storage, so a corrupt hash cannot exhaust the server.
const MAX_MEMORY_KIB = 262_144;
const MAX_PASSES = 10;
const MAX_PARALLELISM = 16;
const MIN_MEMORY_KIB_PER_LANE = 8;

// Salt: 8 to 64 bytes. Hash: 16 to 64 bytes. Both unpadded base64.
const PHC_PATTERN =
  /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([A-Za-z0-9+/]{11,86})\$([A-Za-z0-9+/]{22,86})$/;

const toPhcBase64 = (bytes: Buffer) => bytes.toString("base64").replace(/=+$/, "");

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const hash = await deriveArgon2("argon2id", {
    message: password,
    nonce: salt,
    memory: ARGON2_MEMORY_KIB,
    passes: ARGON2_PASSES,
    parallelism: ARGON2_PARALLELISM,
    tagLength: PASSWORD_HASH_BYTES,
  });
  const parameters = `m=${ARGON2_MEMORY_KIB},t=${ARGON2_PASSES},p=${ARGON2_PARALLELISM}`;
  return `$argon2id$v=19$${parameters}$${toPhcBase64(salt)}$${toPhcBase64(hash)}`;
}

/** Resolves false for a wrong password or a malformed stored hash. */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const match = PHC_PATTERN.exec(storedHash);
  if (!match) return false;

  const [, memoryText, passesText, parallelismText, saltText, hashText] = match;
  const memory = Number(memoryText);
  const passes = Number(passesText);
  const parallelism = Number(parallelismText);
  const withinBounds =
    passes >= 1 &&
    passes <= MAX_PASSES &&
    parallelism >= 1 &&
    parallelism <= MAX_PARALLELISM &&
    memory >= MIN_MEMORY_KIB_PER_LANE * parallelism &&
    memory <= MAX_MEMORY_KIB;
  if (!withinBounds) return false;

  const expected = Buffer.from(hashText, "base64");
  const actual = await deriveArgon2("argon2id", {
    message: password,
    nonce: Buffer.from(saltText, "base64"),
    memory,
    passes,
    parallelism,
    tagLength: expected.length,
  });
  return timingSafeEqual(actual, expected);
}

const SESSION_TOKEN_BYTES = 32;
const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

export type SessionValidity = { expiresAt: Date; revokedAt: Date | null };

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** The token goes to the client; only tokenHash is stored. */
export function createSessionToken(): { token: string; tokenHash: string } {
  const token = randomBytes(SESSION_TOKEN_BYTES).toString("base64url");
  return { token, tokenHash: hashSessionToken(token) };
}

export function sessionExpiresAt(createdAt: Date): Date {
  return new Date(createdAt.getTime() + SESSION_LIFETIME_MS);
}

export function isSessionActive(session: SessionValidity, now: Date): boolean {
  return session.revokedAt === null && now.getTime() < session.expiresAt.getTime();
}

const MAX_LOGIN_FAILURES = 5;
const LOGIN_FAILURE_WINDOW_MS = 15 * 60 * 1000;

export type LoginRateLimit = { allowed: true } | { allowed: false; retryAt: Date };

/** failureTimes: failed attempts from a single IP, in any order. */
export function checkLoginRateLimit(failureTimes: readonly Date[], now: Date): LoginRateLimit {
  const counted = failureTimes
    .map((failureTime) => failureTime.getTime())
    .filter((failureTime) => now.getTime() - failureTime < LOGIN_FAILURE_WINDOW_MS)
    .sort((first, second) => first - second);
  if (counted.length < MAX_LOGIN_FAILURES) return { allowed: true };

  const blockingFailure = counted[counted.length - MAX_LOGIN_FAILURES];
  return { allowed: false, retryAt: new Date(blockingFailure + LOGIN_FAILURE_WINDOW_MS) };
}
