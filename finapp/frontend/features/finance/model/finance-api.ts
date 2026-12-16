import type { FinanceState } from "@/domain/finance/types";
import { requestJson } from "@/infrastructure/api/http-client";
import { readEnvelopeItems, type ApiOptions } from "./api-types";
import { mapFinancePayload } from "./finance-mapper";

async function mapLimit<T, R>(values: T[], limit: number, mapper: (value: T) => Promise<R>): Promise<R[]> {
  const result = new Array<R>(values.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, values.length) }, async () => {
    while (next < values.length) {
      const index = next++;
      result[index] = await mapper(values[index]);
    }
  });
  await Promise.all(workers);
  return result;
}

export async function loadFinanceState({ displayName, getToken, signal }: ApiOptions): Promise<FinanceState> {
  const request = (path: string) => requestJson(path, { getToken, signal });
  const accountEnvelope = await request("/api/v1/accounts");
  const accounts = readEnvelopeItems(accountEnvelope, "Contas");

  const accountChildren = await mapLimit(accounts, 4, async (value) => {
    const id = typeof value === "object" && value && typeof (value as { id?: unknown }).id === "string" ? (value as { id: string }).id : "";
    if (!id) throw new Error("Conta sem ID.");
    const [transactions, bills] = await Promise.all([
      request(`/api/v1/accounts/${encodeURIComponent(id)}/transactions`),
      request(`/api/v1/accounts/${encodeURIComponent(id)}/bills`),
    ]);
    return {
      transactions: readEnvelopeItems(transactions, "Lançamentos"),
      bills: readEnvelopeItems(bills, "Pendências"),
    };
  });

  return mapFinancePayload({
    accounts,
    cards: [],
    transactions: accountChildren.flatMap((group) => group.transactions),
    bills: accountChildren.flatMap((group) => group.bills),
    purchases: [],
  }, displayName);
}
