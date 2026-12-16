import type { Account } from "@/domain/finance/types";
import type { ApiOptions } from "@/features/finance/model/api-types";
import { requestJson } from "@/infrastructure/api/http-client";
import { mapAccount } from "./accounts-mapper";

const accountBody = (input: Omit<Account, "id">) => ({
  name: input.name,
  bank: input.bank || null,
  type: input.type,
  initialBalanceCents: Math.round(input.initialBalance * 100),
});

export async function createRemoteAccount(input: Omit<Account, "id">, options: ApiOptions, idempotencyKey: string): Promise<Account> {
  const response = await requestJson("/api/v1/accounts", {
    method: "POST",
    getToken: options.getToken,
    signal: options.signal,
    idempotencyKey,
    body: {
      name: input.name,
      bank: input.bank,
      type: input.type,
      initialBalanceCents: Math.round(input.initialBalance * 100),
    },
  });
  return mapAccount(response);
}

export async function updateRemoteAccount(id: string, input: Omit<Account, "id">, options: ApiOptions): Promise<Account> {
  return mapAccount(
    await requestJson(`/api/v1/accounts/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: accountBody(input),
      getToken: options.getToken,
      signal: options.signal,
    }),
  );
}

export async function deleteRemoteAccount(id: string, options: ApiOptions): Promise<void> {
  await requestJson(`/api/v1/accounts/${encodeURIComponent(id)}`, {
    method: "DELETE",
    getToken: options.getToken,
    signal: options.signal,
  });
}
