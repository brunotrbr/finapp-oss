import { FIXED_CATEGORIES } from "@/domain/finance/categories";
import type { FinanceState } from "@/domain/finance/types";
import { mapAccount } from "@/features/finance/accounts/accounts-mapper";
import { mapBill } from "@/features/finance/bills/bills-mapper";
import { mapCard } from "@/features/finance/cards/cards-mapper";
import { mapPurchase } from "@/features/finance/purchases/purchases-mapper";
import { mapTransaction } from "@/features/finance/transactions/transactions-mapper";
import { array, object, unique } from "./dto-parsers";

export function mapFinancePayload(payload: unknown, displayName: string): FinanceState {
  const dto = object(payload, "Resposta financeira");
  const accounts = array(dto.accounts, "Contas").map(mapAccount);
  const transactions = array(dto.transactions, "Lançamentos").map(mapTransaction);
  const bills = array(dto.bills, "Pendências").map(mapBill);
  const cards = array(dto.cards, "Cartões").map(mapCard);
  const purchases = array(dto.purchases, "Compras").map(mapPurchase);
  const accountIds = unique(accounts, "contas");
  const cardIds = unique(cards, "cartões");
  unique(transactions, "lançamentos");
  unique(bills, "pendências");
  unique(purchases, "compras");

  if (transactions.some((item) => !accountIds.has(item.accountId))) throw new Error("Lançamento referencia uma conta inexistente.");
  if (bills.some((item) => !accountIds.has(item.accountId))) throw new Error("Pendência referencia uma conta inexistente.");
  if (purchases.some((item) => !cardIds.has(item.cardId))) throw new Error("Compra referencia um cartão inexistente.");

  const categories = [...FIXED_CATEGORIES];
  return { accounts, transactions, bills, cards, purchases, invoicePayments: [], categories, displayName: displayName.trim() || "Usuário" };
}
