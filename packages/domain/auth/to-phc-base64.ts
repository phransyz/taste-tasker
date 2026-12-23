export const toPhcBase64 = (bytes: Buffer) => bytes.toString("base64").replace(/=+$/, "");
