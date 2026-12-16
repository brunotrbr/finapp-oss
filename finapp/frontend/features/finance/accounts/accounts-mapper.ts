import type { Account } from "@/domain/finance/types";
import { cents, currency, object, text } from "@/features/finance/model/dto-parsers";

export function mapAccount(value: unknown): Account {
  const dto = object(value, "Conta");
  currency(dto.currency);
  const type = text(dto.type, "Tipo da conta");
  if (type !== "Corrente" && type !== "Poupança" && type !== "Carteira") throw new Error("Tipo da conta inválido.");
  const bank = dto.bank == null ? "" : text(dto.bank, "Banco", true);
  return {
    id: text(dto.id, "ID da conta"),
    name: text(dto.name, "Nome da conta"),
    bank,
    type,
    initialBalance: cents(dto.initialBalanceCents, "Saldo inicial"),
  };
}
