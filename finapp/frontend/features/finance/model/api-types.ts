export type ApiOptions = {
  displayName: string;
  getToken: () => Promise<string>;
  signal?: AbortSignal;
};

export const readEnvelopeItems = (value: unknown, label: string): unknown[] => {
  if (!value || typeof value !== "object" || !Array.isArray((value as { items?: unknown }).items)) {
    throw new Error(`${label} retornou um envelope inválido.`);
  }
  return (value as { items: unknown[] }).items;
};
