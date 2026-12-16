import { afterEach, describe, expect, it, vi } from "vitest";
import { createRemoteBill, deleteRemoteBill, payRemoteBill, updateRemoteBill } from "./bills-api";

const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { "Content-Type": "application/json" } });

describe("bills-api", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("paga pendência com chave estável e mapeia pendência e débito", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.test");
    const response = {
      bill: { id: "bill-1", accountId: "account-1", description: "Internet", amountCents: 12000, dueDate: "2026-10-22", status: "paid", paidOn: "2026-10-18", paymentTransactionId: "payment-1", currency: "BRL" },
      transaction: { id: "payment-1", accountId: "account-1", description: "Internet", amountCents: -12000, date: "2026-10-18", category: "Outros", note: "Pagamento de pendência", currency: "BRL" },
    };
    const fetchMock = vi.fn().mockResolvedValue(json(response));
    vi.stubGlobal("fetch", fetchMock);

    const result = await payRemoteBill("bill-1", { accountId: "account-1", paidOn: "2026-10-18" }, { displayName: "Ana", getToken: async () => "token" }, "payment-key");

    expect(result.bill.status).toBe("paid");
    expect(result.transaction.amount).toBe(-120);
    expect(fetchMock).toHaveBeenCalledWith("https://api.example.test/api/v1/bills/bill-1/payments", expect.objectContaining({ method: "POST" }));
  });

  it("cobre POST, PATCH e DELETE de pendências", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.test");
    const bill = { id: "bill-1", accountId: "account-1", description: "Conta", amountCents: 2000, dueDate: "2026-10-30", status: "open", paidOn: null, paymentTransactionId: null, currency: "BRL" };
    const fetchMock = vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
      if (init?.method === "DELETE") return new Response(null, { status: 204 });
      return json(bill);
    });
    vi.stubGlobal("fetch", fetchMock);
    const options = { displayName: "Ana", getToken: async () => "token" };

    await createRemoteBill({ accountId: "account-1", description: "Conta", amount: 20, dueDate: "2026-10-30" }, options, "bill-key");
    await updateRemoteBill("bill-1", { accountId: "account-1", description: "Conta", amount: 20, dueDate: "2026-10-30" }, options);
    await deleteRemoteBill("bill-1", options);

    expect(fetchMock.mock.calls.map(([url, init]) => [String(url).replace("https://api.example.test", ""), (init as RequestInit).method])).toEqual([
      ["/api/v1/bills", "POST"],
      ["/api/v1/bills/bill-1", "PATCH"],
      ["/api/v1/bills/bill-1", "DELETE"],
    ]);
    expect((fetchMock.mock.calls[0][1]?.headers as Record<string, string>)["Idempotency-Key"]).toBe("bill-key");
  });
});
