import { ExpenseItem, Traveler } from './types';

export interface TravelerBalance {
  name: string;
  paid: number;
  owed: number;
  net: number; // positive => others owe them; negative => they owe the group
}

export interface SettlementTransfer {
  from: string;
  to: string;
  amount: number;
}

export function computeBalances(
  travelers: Traveler[],
  expenses: ExpenseItem[]
): {
  balances: TravelerBalance[];
  totalSpent: number;
  settlements: SettlementTransfer[];
} {
  const names = travelers.map((t) => t.name);
  const map: Record<string, { paid: number; owed: number }> = {};

  for (const name of names) {
    map[name] = { paid: 0, owed: 0 };
  }

  let totalSpent = 0;

  for (const exp of expenses) {
    const amount = Number(exp.amount) || 0;
    if (amount <= 0) continue;

    if (!map[exp.paidBy]) {
      map[exp.paidBy] = { paid: 0, owed: 0 };
    }

    const participants = (exp.splitAmong && exp.splitAmong.length > 0 ? exp.splitAmong : names).filter(Boolean);
    if (participants.length === 0) continue;

    if (!exp.isSettlement) {
      totalSpent += amount;
    }

    map[exp.paidBy].paid += amount;
    const share = amount / participants.length;
    for (const p of participants) {
      if (!map[p]) map[p] = { paid: 0, owed: 0 };
      map[p].owed += share;
    }
  }

  const balances: TravelerBalance[] = Object.entries(map).map(([name, { paid, owed }]) => ({
    name,
    paid: round2(paid),
    owed: round2(owed),
    net: round2(paid - owed),
  }));

  const settlements = computeSettlements(balances);

  return {
    balances,
    totalSpent: round2(totalSpent),
    settlements,
  };
}

/**
 * Greedy minimum-transfer solver: pairs largest debtor with largest creditor.
 */
function computeSettlements(balances: TravelerBalance[]): SettlementTransfer[] {
  const debtors = balances
    .filter((b) => b.net < -0.01)
    .map((b) => ({ name: b.name, amount: -b.net }))
    .sort((a, b) => b.amount - a.amount);

  const creditors = balances
    .filter((b) => b.net > 0.01)
    .map((b) => ({ name: b.name, amount: b.net }))
    .sort((a, b) => b.amount - a.amount);

  const transfers: SettlementTransfer[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const amt = round2(Math.min(debtor.amount, creditor.amount));

    if (amt >= 0.01) {
      transfers.push({ from: debtor.name, to: creditor.name, amount: amt });
    }

    debtor.amount = round2(debtor.amount - amt);
    creditor.amount = round2(creditor.amount - amt);

    if (debtor.amount < 0.01) i++;
    if (creditor.amount < 0.01) j++;
  }

  return transfers;
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      maximumFractionDigits: ['KRW', 'JPY', 'VND', 'IDR'].includes(currency) ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
