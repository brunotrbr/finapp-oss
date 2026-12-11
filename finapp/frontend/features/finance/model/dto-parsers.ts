export type RecordValue = Record<string, unknown>;

export const object = (value: unknown, label: string): RecordValue => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${label} inválido.`);
  return value as RecordValue;
};

export const array = (value: unknown, label: string): unknown[] => {
  if (!Array.isArray(value)) throw new Error(`${label} deve ser uma lista.`);
  return value;
};

export const text = (value: unknown, label: string, allowEmpty = false): string => {
  if (typeof value !== "string" || (!allowEmpty && !value.trim())) throw new Error(`${label} inválido.`);
  return value;
};

export const integer = (value: unknown, label: string): number => {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) throw new Error(`${label} deve ser um inteiro seguro.`);
  return value;
};

export const cents = (value: unknown, label: string): number => integer(value, label) / 100;

export const day = (value: unknown, label: string): number => {
  const parsed = integer(value, label);
  if (parsed < 1 || parsed > 31) throw new Error(`${label} deve estar entre 1 e 31.`);
  return parsed;
};

export const isoDate = (value: unknown, label: string): string => {
  const parsed = text(value, label);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(parsed)) throw new Error(`${label} deve usar YYYY-MM-DD.`);
  const [year, month, date] = parsed.split("-").map(Number);
  const candidate = new Date(Date.UTC(year, month - 1, date));
  if (candidate.getUTCFullYear() !== year || candidate.getUTCMonth() !== month - 1 || candidate.getUTCDate() !== date) throw new Error(`${label} inválida.`);
  return parsed;
};

export const currency = (value: unknown) => {
  if (value !== "BRL") throw new Error("Moeda não suportada; esperado BRL.");
};

export const unique = <T extends { id: string }>(items: T[], label: string) => {
  const ids = new Set<string>();
  for (const item of items) {
    if (ids.has(item.id)) throw new Error(`ID duplicado em ${label}: ${item.id}.`);
    ids.add(item.id);
  }
  return ids;
};
