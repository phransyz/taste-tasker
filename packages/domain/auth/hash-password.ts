import { argon2, randomBytes } from "node:crypto";
import { promisify } from "node:util";
import { toPhcBase64 } from "./to-phc-base64.ts";

const deriveArgon2 = promisify(argon2);

// OWASP Password Storage Cheat Sheet minimum for Argon2id: 19 MiB, 2 passes, 1 lane.
const ARGON2_MEMORY_KIB = 19_456;
const ARGON2_PASSES = 2;
const ARGON2_PARALLELISM = 1;
const SALT_BYTES = 16;
const PASSWORD_HASH_BYTES = 32;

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
