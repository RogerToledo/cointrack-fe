export interface ReconcileCheckState {
  bank: boolean;
  cointrack: boolean;
}

export interface ReconcileDraftPurchase {
  tempId: string;
  description: string;
  amount: number;
  date: string;
  installment_number: number;
  place: string;
  payment_type_id: string;
  credit_card_id: string;
  purchase_type_id: string;
  person_id: string;
  person_name: string;
  purchase_type_name: string;
  credit_card_label: string;
}

export function getDraftInvoiceValue(draft: ReconcileDraftPurchase): number {
  if (draft.installment_number > 1) {
    return Math.round((draft.amount / draft.installment_number) * 100) / 100;
  }
  return draft.amount;
}

export function parseBRLAmount(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return NaN;
  const normalized = trimmed.includes(',')
    ? trimmed.replace(/\./g, '').replace(',', '.')
    : trimmed;
  return parseFloat(normalized);
}
