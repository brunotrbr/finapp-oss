import type { Transaction } from "@/domain/finance/types";
import type { ApiOptions } from "@/features/finance/model/api-types";
import { requestJson } from "@/infrastructure/api/http-client";
import { mapTransaction } from "./transactions-mapper";

const transactionBody = (input: Omit<Transaction, "id">) => ({
  ...input,
  amountCents: Math.round(input.amount * 100),
  amount: undefined,
});

export async function createRemoteTransaction(input: Omit<Transaction, "id">, options: ApiOptions, idempotencyKey: string): Promise<Transaction> {
  return mapTransaction(
    await requestJson("/api/v1/transactions", {
      method: "POST",
      body: transactionBody(input),
      idempotencyKey,
      getToken: options.getToken,
      signal: options.signal,
    }),
  );
}

export async function updateRemoteTransaction(id: string, input: Omit<Transaction, "id">, options: ApiOptions): Promise<Transaction> {
  return mapTransaction(
    await requestJson(`/api/v1/transactions/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: transactionBody(input),
      getToken: options.getToken,
      signal: options.signal,
    }),
  );
}

export async function deleteRemoteTransaction(id: string, options: ApiOptions): Promise<void> {
  await requestJson(`/api/v1/transactions/${encodeURIComponent(id)}`, {
    method: "DELETE",
    getToken: options.getToken,
    signal: options.signal,
  });
}
