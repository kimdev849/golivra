/**
 * Historique local des transactions de paiement d'une commande.
 * Conservé sur l'appareil (AsyncStorage) pour que le client retrouve
 * chaque tentative (référence, montant, opérateur, statut).
 */

import { SafeAsyncStorage } from '@/lib/safe-async-storage';
import {
  operatorLabel,
  paymentFailureMessage,
  paymentReference,
  paymentStatusLabel,
  type PaymentInfo,
  type PaymentUiState,
} from '@/lib/payment-flow';

export type PaymentHistoryEntry = {
  key: string;
  date: string;
  reference: string;
  montant: number;
  operateur: string;
  statut: PaymentUiState;
  statut_label: string;
  message: string;
};

const MAX_HISTORY = 20;

function storageKey(orderId: string): string {
  return `golivra_payment_history_${orderId}`;
}

export function buildHistoryEntry(
  paiement: PaymentInfo,
  state: PaymentUiState,
  now: string = new Date().toISOString(),
): PaymentHistoryEntry {
  const reference = paymentReference(paiement);
  let message = '';
  if (state === 'reussi') message = 'Paiement confirmé par le backend.';
  else if (state === 'echoue') message = paymentFailureMessage(paiement.failure_reason);
  else if (state === 'en_attente') message = 'En attente de confirmation.';
  else if (state === 'erreur_technique') message = 'Vérification nécessaire.';
  else message = 'Initialisation du paiement.';
  return {
    key: `${reference}|${paiement.statut || state}|${paiement.failure_reason || ''}`,
    date: paiement.cree_le && state !== 'reussi' ? now : paiement.paye_at || now,
    reference,
    montant: Number(paiement.montant_fcfa ?? 0),
    operateur: operatorLabel(paiement.methode),
    statut: state,
    statut_label: paymentStatusLabel(paiement.statut),
    message,
  };
}

export async function loadPaymentHistory(orderId: string): Promise<PaymentHistoryEntry[]> {
  try {
    const raw = await SafeAsyncStorage.getItem(storageKey(orderId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PaymentHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export async function appendPaymentHistory(
  orderId: string,
  entry: PaymentHistoryEntry,
): Promise<PaymentHistoryEntry[]> {
  const existing = await loadPaymentHistory(orderId);
  if (existing.some((e) => e.key === entry.key)) return existing;
  const next = [entry, ...existing].slice(0, MAX_HISTORY);
  try {
    await SafeAsyncStorage.setItem(storageKey(orderId), JSON.stringify(next));
  } catch {
    // stockage indisponible : l'historique reste en mémoire dans l'écran
  }
  return next;
}
