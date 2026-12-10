export function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function isValidCpf(value: string): boolean {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const digit = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(cpf[i]) * (len + 1 - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return digit(9) === Number(cpf[9]) && digit(10) === Number(cpf[10]);
}

export function formatCpf(value: string): string {
  const d = onlyDigits(value).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}

/** Celular BR: DDD válido + 9 dígitos começando com 9. Retorna E.164 ou null. */
export function normalizeBrMobile(value: string): string | null {
  let d = onlyDigits(value);
  if (d.length === 13 && d.startsWith("55")) d = d.slice(2);
  if (d.length !== 11) return null;
  const ddd = Number(d.slice(0, 2));
  if (ddd < 11 || ddd > 99 || d[2] !== "9") return null;
  return `+55${d}`;
}

export function formatBrPhone(value: string): string {
  const d = onlyDigits(value).slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export const IDENTITY_FILE_TYPES = ["image/jpeg", "image/png", "application/pdf"] as const;
export const IDENTITY_FILE_MAX_BYTES = 5 * 1024 * 1024;

export function identityFileError(file: { type: string; size: number } | null, label: string): string | null {
  if (!file || file.size === 0) return `Envie ${label}.`;
  if (!(IDENTITY_FILE_TYPES as readonly string[]).includes(file.type)) return `${label}: use JPG, PNG ou PDF.`;
  if (file.size > IDENTITY_FILE_MAX_BYTES) return `${label}: máximo de 5 MB.`;
  return null;
}
