import { describe, expect, it } from "vitest";
import { formatBrPhone, formatCpf, identityFileError, isValidCpf, normalizeBrMobile } from "./br-docs";

describe("br-docs", () => {
  it("valida CPF pelos dígitos verificadores", () => {
    expect(isValidCpf("529.982.247-25")).toBe(true);
    expect(isValidCpf("52998224724")).toBe(false);
    expect(isValidCpf("111.111.111-11")).toBe(false);
    expect(isValidCpf("123")).toBe(false);
  });

  it("formata CPF e telefone", () => {
    expect(formatCpf("52998224725")).toBe("529.982.247-25");
    expect(formatBrPhone("11987654321")).toBe("(11) 98765-4321");
  });

  it("normaliza celular brasileiro", () => {
    expect(normalizeBrMobile("(11) 98765-4321")).toBe("+5511987654321");
    expect(normalizeBrMobile("+55 21 99999-0000")).toBe("+5521999990000");
    expect(normalizeBrMobile("11 3456-7890")).toBeNull();
    expect(normalizeBrMobile("09 98765-4321")).toBeNull();
  });

  it("valida arquivos de identidade", () => {
    expect(identityFileError(null, "o documento")).toMatch(/Envie/);
    expect(identityFileError({ type: "image/gif", size: 10 }, "Documento")).toMatch(/JPG/);
    expect(identityFileError({ type: "image/png", size: 6 * 1024 * 1024 }, "Documento")).toMatch(/5 MB/);
    expect(identityFileError({ type: "application/pdf", size: 10 }, "Documento")).toBeNull();
  });
});
