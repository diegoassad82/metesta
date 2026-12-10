// @vitest-environment node
import { beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { blindIndex, decryptBytes, decryptText, encryptBytes, encryptText } from "./crypto";

describe("identity crypto", () => {
  beforeAll(() => {
    process.env.METESTA_ENCRYPTION_KEY = randomBytes(32).toString("base64");
  });

  it("cifra e decifra texto com IV aleatório", () => {
    const a = encryptText("52998224725");
    const b = encryptText("52998224725");
    expect(a).not.toBe(b);
    expect(a).not.toContain("52998224725");
    expect(decryptText(a)).toBe("52998224725");
  });

  it("cifra e decifra bytes", () => {
    const file = randomBytes(2048);
    expect(decryptBytes(encryptBytes(file)).equals(file)).toBe(true);
  });

  it("rejeita conteúdo adulterado", () => {
    const sealed = encryptBytes(Buffer.from("documento"));
    sealed[sealed.length - 1] ^= 1;
    expect(() => decryptBytes(sealed)).toThrow();
  });

  it("gera índice cego determinístico e separado por tipo", () => {
    expect(blindIndex("cpf", "52998224725")).toBe(blindIndex("cpf", "52998224725"));
    expect(blindIndex("cpf", "52998224725")).not.toBe(blindIndex("phone", "52998224725"));
  });

  it("falha sem chave válida", () => {
    const key = process.env.METESTA_ENCRYPTION_KEY;
    process.env.METESTA_ENCRYPTION_KEY = "curta";
    expect(() => encryptText("x")).toThrow(/32 bytes/);
    process.env.METESTA_ENCRYPTION_KEY = key;
  });
});
