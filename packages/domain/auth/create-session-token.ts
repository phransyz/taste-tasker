import { randomBytes } from "node:crypto";
import { hashSessionToken } from "./hash-session-token.ts";
import type { SessionToken } from "./session.types.ts";

const SESSION_TOKEN_BYTES = 32;

/** The token goes to the client; only tokenHash is stored. */
export function createSessionToken(): SessionToken {
  const token = randomBytes(SESSION_TOKEN_BYTES).toString("base64url");
  return { token, tokenHash: hashSessionToken(token) };
}
