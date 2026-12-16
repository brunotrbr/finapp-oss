import { afterEach, describe, expect, it, vi } from "vitest";
import { createRemoteAccount, deleteRemoteAccount, updateRemoteAccount } from "./accounts-api";
import { mapAccount } from "./accounts-mapper";

const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { "Content-Type": "application/json" } });
const account = { id: "account-1", name: "Principal", bank: "Banco", type: "Corrente", initialBalanceCents: 10000, balanceCents: 12500, currency: "BRL" };

describe("accounts-api", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reutiliza a chave de idempotência fornecida pela submissão", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.test");
    const fetchMock = vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
      expect((init?.headers as Record<string, string>)["Idempotency-Key"]).toBe("stable-submission-key");
      return json(account, 201);
    });
    vi.stubGlobal("fetch", fetchMock);

    await createRemoteAccount(
      { name: "Principal", bank: "Banco", type: "Corrente", initialBalance: 100 },
      { displayName: "Ana", getToken: async () => "token" },
      "stable-submission-key",
    );

    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("cobre PATCH e DELETE de contas", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.test");
    const fetchMock = vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
      if (init?.method === "DELETE") return new Response(null, { status: 204 });
      return json({ ...account, bank: null });
    });
    vi.stubGlobal("fetch", fetchMock);
    const options = { displayName: "Ana", getToken: async () => "token" };

    await updateRemoteAccount("account-1", { name: "Carteira", bank: "", type: "Carteira", initialBalance: 100 }, options);
    await deleteRemoteAccount("account-1", options);

    expect(fetchMock.mock.calls.map(([url, init]) => [String(url).replace("https://api.example.test", ""), (init as RequestInit).method])).toEqual([
      ["/api/v1/accounts/account-1", "PATCH"],
      ["/api/v1/accounts/account-1", "DELETE"],
    ]);
  });

  it("normaliza instituição nula como conta sem banco", () => {
    expect(mapAccount({ ...account, bank: null }).bank).toBe("");
  });
});
