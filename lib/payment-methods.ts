/** Méthodes de paiement client (schéma `methode_paiement`). */
export const CLIENT_PAYMENT_METHODS = [
  { id: 'airtel_money' as const, label: 'Airtel Money', shortLabel: 'Airtel' },
  { id: 'mtn_money' as const, label: 'MTN Mobile Money', shortLabel: 'MTN' },
] as const;

export type ClientPaymentMethodId = (typeof CLIENT_PAYMENT_METHODS)[number]['id'];

export function isClientPaymentMethod(value: string): value is ClientPaymentMethodId {
  return value === 'airtel_money' || value === 'mtn_money';
}

/**
 * Déduit l'opérateur Mobile Money Congo depuis le numéro :
 *   24206… → mtn_money ; 24205… → airtel_money ; sinon null.
 */
export function detectClientPaymentMethodFromPhone(phone?: string | null): ClientPaymentMethodId | null {
  if (!phone) return null;
  let digits = String(phone).replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 9) digits = `242${digits}`;
  if (digits.length !== 12 || !digits.startsWith('242')) return null;
  if (digits.startsWith('24206')) return 'mtn_money';
  if (digits.startsWith('24205')) return 'airtel_money';
  return null;
}
