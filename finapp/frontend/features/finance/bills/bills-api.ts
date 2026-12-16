import type { Bill, Transaction } from "@/domain/finance/types";
import type { ApiOptions } from "@/features/finance/model/api-types";
import { mapTransaction } from "@/features/finance/transactions/transactions-mapper";
import { requestJson } from "@/infrastructure/api/http-client";
import { mapBill } from "./bills-mapper";

const billBody = (input: Omit<Bill, "id" | "status" | "paidOn" | "paymentTransactionId">) => ({
  accountId: input.accountId,
  description: input.description,
  amountCents: Math.round(input.amount * 100),
  dueDate: input.dueDate,
});

export async function createRemoteBill(
  input: Omit<Bill, "id" | "status" | "paidOn" | "paymentTransactionId">,
  options: ApiOptions,
  idempotencyKey: string,
): Promise<Bill> {
  return mapBill(
    await requestJson("/api/v1/bills", {
      method: "POST",
      body: billBody(input),
      idempotencyKey,
      getToken: options.getToken,
      signal: options.signal,
    }),
  );
}

export async function updateRemoteBill(
  id: string,
  input: Omit<Bill, "id" | "status" | "paidOn" | "paymentTransactionId">,
  options: ApiOptions,
): Promise<Bill> {
  return mapBill(
    await requestJson(`/api/v1/bills/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: billBody(input),
      getToken: options.getToken,
      signal: options.signal,
    }),
  );
}

export async function deleteRemoteBill(id: string, options: ApiOptions): Promise<void> {
  await requestJson(`/api/v1/bills/${encodeURIComponent(id)}`, {
    method: "DELETE",
    getToken: options.getToken,
    signal: options.signal,
  });
}

export async function payRemoteBill(
  id: string,
  input: { accountId: string; paidOn: string },
  options: ApiOptions,
  idempotencyKey: string,
): Promise<{ bill: Bill; transaction: Transaction }> {
  const value = await requestJson(`/api/v1/bills/${encodeURIComponent(id)}/payments`, {
    method: "POST",
    body: input,
    idempotencyKey,
    getToken: options.getToken,
    signal: options.signal,
  });
  if (!value || typeof value !== "object") throw new Error("Pagamento retornou uma resposta inválida.");
  const response = value as { bill?: unknown; transaction?: unknown };
  return { bill: mapBill(response.bill), transaction: mapTransaction(response.transaction) };
}
