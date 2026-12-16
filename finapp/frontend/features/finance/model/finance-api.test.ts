import { afterEach, describe, expect, it, vi } from "vitest";
import { loadFinanceState } from "./finance-api";

const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { "Content-Type": "application/json" } });
const account = { id: "account-1", name: "Principal", bank: "Banco", type: "Corrente", initialBalanceCents: 10000, balanceCents: 12500, currency: "BRL" };

describe("loadFinanceState", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("busca somente o núcleo do MVP, usa token em cada request e hidrata atomicamente", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.test");
    const calls: string[] = [];
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      calls.push(url);
      expect((init?.headers as Record<string, string>).Authorization).toMatch(/^Bearer token-/);
      if (url.endsWith("/accounts")) return json({ items: [account], nextCursor: null });
      if (url.includes("/accounts/account-1/transactions")) return json({ items: [{ id: "transaction-1", accountId: "account-1", description: "Entrada", amountCents: 2500, date: "2026-10-05", category: "Trabalho", note: "", currency: "BRL" }], nextCursor: null });
      if (url.includes("/accounts/account-1/bills")) return json({ items: [], nextCursor: null });
      return json({}, 404);
    });
    vi.stubGlobal("fetch", fetchMock);
    let tokenNumber = 0;

    const state = await loadFinanceState({ displayName: "Ana", getToken: async () => `token-${++tokenNumber}` });

    expect(state.accounts).toHaveLength(1);
    expect(state.transactions[0].amount).toBe(25);
    expect(calls).toEqual(expect.arrayContaining([
      "https://api.example.test/api/v1/accounts",
      "https://api.example.test/api/v1/accounts/account-1/transactions",
      "https://api.example.test/api/v1/accounts/account-1/bills",
    ]));
    expect(calls.some((url) => url.includes("/cards"))).toBe(false);
    expect(state.cards).toEqual([]);
    expect(tokenNumber).toBe(3);
  });

  it("rejeita toda a hidratação quando uma resposta parcial é inválida", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.test");
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.endsWith("/accounts")) return json({ items: [account], nextCursor: null });
      if (url.includes("/transactions")) return json({ items: [], nextCursor: null });
      return json({ items: [{ id: "bill-1", accountId: "missing", description: "Inválida", amountCents: 100, dueDate: "2026-10-20", currency: "BRL" }], nextCursor: null });
    }));

    await expect(loadFinanceState({ displayName: "Ana", getToken: async () => "token" })).rejects.toThrow(/conta inexistente/i);
  });
});
