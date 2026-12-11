import type { Purchase } from "@/domain/finance/types";
import { cents, currency, integer, isoDate, object, text } from "@/features/finance/model/dto-parsers";

export function mapPurchase(value: unknown): Purchase {
  const dto = object(value, "Compra");
  currency(dto.currency);
  const amount = cents(dto.amountCents, "Valor da compra");
  const installments = integer(dto.installments, "Parcelas");
  if (amount <= 0 || installments <= 0) throw new Error("Valor e parcelas da compra devem ser positivos.");
  return {
    id: text(dto.id, "ID da compra"),
    cardId: text(dto.cardId, "Cartão da compra"),
    description: text(dto.description, "Descrição da compra"),
    amount,
    date: isoDate(dto.date, "Data da compra"),
    installments,
  };
}
