import type { CreditCard } from "@/domain/finance/types";
import { cents, currency, day, object, text } from "@/features/finance/model/dto-parsers";

export function mapCard(value: unknown): CreditCard {
  const dto = object(value, "Cartão");
  currency(dto.currency);
  const limit = cents(dto.limitCents, "Limite do cartão");
  if (limit <= 0) throw new Error("Limite do cartão deve ser positivo.");
  return {
    id: text(dto.id, "ID do cartão"),
    name: text(dto.name, "Nome do cartão"),
    limit,
    closingDay: day(dto.closingDay, "Dia de fechamento"),
    dueDay: day(dto.dueDay, "Dia de vencimento"),
  };
}
