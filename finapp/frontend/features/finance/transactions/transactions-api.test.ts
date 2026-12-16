import { afterEach, describe, expect, it, vi } from "vitest";
import { createRemoteTransaction, deleteRemoteTransaction, updateRemoteTransaction } from "./transactions-api";

const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { "Content-Type": "application/json" } });

describe("transactions-api", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("cria lançamento em centavos no contrato aprovado", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.test");
    const response = { id: "transaction-2", accountId: "account-1", description: "Mercado", amountCents: -2599, date: "2026-10-20", category: "Alimentação", note: "", currency: "BRL" };
    const fetchMock = vi.fn().mockResolvedValue(json(response, 201));
    vi.stubGlobal("fetch", fetchMock);

    await createRemoteTransaction(
      { accountId: "account-1", description: "Mercado", amount: -25.99, date: "2026-10-20", category: "Alimentação", note: "" },
      { displayName: "Ana", getToken: async () => "token" },
      "transaction-key",
    );

    expect(fetchMock).toHaveBeenCalledWith("https://api.example.test/api/v1/transactions", expect.objectContaining({ method: "POST" }));
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(String(init.body))).toEqual(expect.objectContaining({ amountCents: -2599 }));
  });

  it("cobre PATCH e DELETE de lançamentos", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.test");
    const transaction = { id: "transaction-1", accountId: "account-1", description: "Ajuste", amountCents: -1000, date: "2026-10-20", category: "Outros", note: "", currency: "BRL" };
    const fetchMock = vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
      if (init?.method === "DELETE") return new Response(null, { status: 204 });
      return json(transaction);
    });
    vi.stubGlobal("fetch", fetchMock);
    const options = { displayName: "Ana", getToken: async () => "token" };

    await updateRemoteTransaction("transaction-1", { accountId: "account-1", description: "Ajuste", amount: -10, date: "2026-10-20", category: "Outros", note: "" }, options);
    await deleteRemoteTransaction("transaction-1", options);

    expect(fetchMock.mock.calls.map(([url, init]) => [String(url).replace("https://api.example.test", ""), (init as RequestInit).method])).toEqual([
      ["/api/v1/transactions/transaction-1", "PATCH"],
      ["/api/v1/transactions/transaction-1", "DELETE"],
    ]);
  });
});
