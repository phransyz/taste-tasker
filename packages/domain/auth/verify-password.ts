import { argon2, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const deriveArgon2 = promisify(argon2);

// Ceilings for parameters read back from storage, so a corrupt hash cannot exhaust the server.
const MAX_MEMORY_KIB = 262_144;
const MAX_PASSES = 10;
const MAX_PARALLELISM = 16;
const MIN_MEMORY_KIB_PER_LANE = 8;

// Salt: 8 to 64 bytes. Hash: 16 to 64 bytes. Both unpadded base64.
const PHC_PATTERN =
  /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([A-Za-z0-9+/]{11,86})\$([A-Za-z0-9+/]{22,86})$/;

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
