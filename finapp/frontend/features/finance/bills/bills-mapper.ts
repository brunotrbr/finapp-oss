import type { Bill } from "@/domain/finance/types";
import { cents, currency, isoDate, object, text } from "@/features/finance/model/dto-parsers";

export function mapBill(value: unknown): Bill {
  const dto = object(value, "Pendência");
  currency(dto.currency);
  const amount = cents(dto.amountCents, "Valor da pendência");
  if (amount <= 0) throw new Error("Valor da pendência deve ser positivo.");
  const status = dto.status === undefined ? "open" : text(dto.status, "Status da pendência");
  if (status !== "open" && status !== "paid") throw new Error("Status da pendência inválido.");
  const paidOn = dto.paidOn == null ? undefined : isoDate(dto.paidOn, "Data de pagamento");
  const paymentTransactionId = dto.paymentTransactionId == null ? undefined : text(dto.paymentTransactionId, "Lançamento de pagamento");
  if (status === "paid" && (!paidOn || !paymentTransactionId)) throw new Error("Pendência paga sem dados de pagamento.");
  return {
    id: text(dto.id, "ID da pendência"),
    accountId: text(dto.accountId, "Conta da pendência"),
    description: text(dto.description, "Descrição da pendência"),
    amount,
    dueDate: isoDate(dto.dueDate, "Vencimento da pendência"),
    status,
    paidOn,
    paymentTransactionId,
  };
}
