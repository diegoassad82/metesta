import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from "node:crypto";

const VERSION = "v1";
const IV_BYTES = 12;
const TAG_BYTES = 16;

function masterKey(): Buffer {
  const raw = process.env.METESTA_ENCRYPTION_KEY;
  if (!raw) throw new Error("METESTA_ENCRYPTION_KEY não configurada.");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("METESTA_ENCRYPTION_KEY deve ter 32 bytes em base64.");
  return key;
}

// Chaves separadas por finalidade, derivadas da mesma chave mestra.
function subKey(info: string): Buffer {
  return Buffer.from(hkdfSync("sha256", masterKey(), Buffer.alloc(0), `metesta:${info}`, 32));
}

export function encryptBytes(plain: Buffer): Buffer {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", subKey("enc"), iv);
  const body = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]);
}

export function decryptBytes(sealed: Buffer): Buffer {
  const iv = sealed.subarray(0, IV_BYTES);
  const tag = sealed.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
  const decipher = createDecipheriv("aes-256-gcm", subKey("enc"), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(sealed.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]);
}

export function encryptText(plain: string): string {
  return `${VERSION}:${encryptBytes(Buffer.from(plain, "utf8")).toString("base64")}`;
}

export function decryptText(sealed: string): string {
  const [version, payload] = sealed.split(":");
  if (version !== VERSION || !payload) throw new Error("Formato cifrado desconhecido.");
  return decryptBytes(Buffer.from(payload, "base64")).toString("utf8");
}

export function blindIndex(kind: "cpf" | "phone", normalized: string): string {
  return createHmac("sha256", subKey(`hash:${kind}`)).update(normalized).digest("hex");
}
