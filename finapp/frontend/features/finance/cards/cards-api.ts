import type { CreditCard } from "@/domain/finance/types";
import type { ApiOptions } from "@/features/finance/model/api-types";
import { requestJson } from "@/infrastructure/api/http-client";
import { mapCard } from "./cards-mapper";

export async function createRemoteCard(input: Omit<CreditCard, "id">, options: ApiOptions, idempotencyKey: string): Promise<CreditCard> {
  const response = await requestJson("/api/v1/cards", {
    method: "POST",
    getToken: options.getToken,
    signal: options.signal,
    idempotencyKey,
    body: {
      name: input.name,
      limitCents: Math.round(input.limit * 100),
      closingDay: input.closingDay,
      dueDay: input.dueDay,
    },
  });
  return mapCard(response);
}
