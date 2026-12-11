import type { Transaction } from "@/domain/finance/types";
import { cents, currency, isoDate, object, text } from "@/features/finance/model/dto-parsers";

export function mapTransaction(value: unknown): Transaction {
  const dto = object(value, "Lançamento");
  currency(dto.currency);
  const amount = cents(dto.amountCents, "Valor do lançamento");
  if (amount === 0) throw new Error("Valor do lançamento não pode ser zero.");
  return {
    id: text(dto.id, "ID do lançamento"),
    accountId: text(dto.accountId, "Conta do lançamento"),
    description: text(dto.description, "Descrição do lançamento"),
    amount,
    date: isoDate(dto.date, "Data do lançamento"),
    category: text(dto.category, "Categoria"),
    note: text(dto.note, "Observação", true),
  };
}
