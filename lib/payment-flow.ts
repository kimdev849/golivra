/**
 * États visuels du paiement Mobile Money (PawaPay).
 *
 * Règles :
 *  - « reussi » UNIQUEMENT quand le backend confirme statut = valide
 *    (webhook/vérification COMPLETED). ACCEPTED, SUBMITTED, PENDING,
 *    PROCESSING ne sont jamais des succès.
 *  - « erreur_technique » quand le statut est inconnu (vérification
 *    indisponible) : on ne prétend jamais que le paiement a échoué.
 *  - Aucun comportement ne dépend du mode sandbox ou live.
 */

export type PaymentUiState =
  | 'initialisation'
  | 'en_attente'
  | 'reussi'
  | 'echoue'
  | 'erreur_technique';

export type PaymentInfo = {
  id?: string;
  statut?: string | null;
  methode?: string | null;
  montant_fcfa?: number | null;
  reference?: string | null;
  pawapay_deposit_id?: string | null;
  failure_reason?: string | null;
  verification?: string | null;
  paye_at?: string | null;
  cree_le?: string | null;
};

const NON_TERMINAL_STATUSES = new Set(['accepted', 'submitted', 'pending', 'processing', 'in_progress']);

export function resolvePaymentUiState(input: {
  statut?: string | null;
  verification?: string | null;
  initializing?: boolean;
  technicalError?: boolean;
}): PaymentUiState | null {
  if (input.initializing) return 'initialisation';
  if (input.technicalError) return 'erreur_technique';

  const statut = String(input.statut || '').trim().toLowerCase();
  if (!statut) return null;

  // Défensif : un statut opérateur non terminal reste « en attente ».
  if (NON_TERMINAL_STATUSES.has(statut)) return 'en_attente';

  if (statut === 'valide') return 'reussi';
  if (statut === 'echoue' || statut === 'annule' || statut === 'refuse') return 'echoue';
  if (statut === 'en_attente') {
    if (input.verification === 'indisponible') return 'erreur_technique';
    return 'en_attente';
  }
  // rembourse, etc. : pas de fenêtre de paiement.
  return null;
}

export function paymentStatusLabel(statut?: string | null): string {
  const s = String(statut || '').trim().toLowerCase();
  if (s === 'valide') return 'Payé';
  if (s === 'echoue' || s === 'annule' || s === 'refuse') return 'Échoué';
  if (s === 'en_attente' || NON_TERMINAL_STATUSES.has(s)) return 'En attente';
  if (s === 'rembourse') return 'Remboursé';
  return '—';
}

export function operatorLabel(methode?: string | null): string {
  const m = String(methode || '').trim().toLowerCase();
  if (m === 'mtn_money' || m === 'mtn' || m === 'mtn_momo_cog' || m === 'mtn_cog') return 'MTN Mobile Money';
  if (m === 'airtel_money' || m === 'airtel' || m === 'airtel_cog') return 'Airtel Money';
  return 'Mobile Money';
}

/** Référence de transaction affichable (jamais un secret). */
export function paymentReference(paiement?: PaymentInfo | null, fallback?: string | null): string {
  const ref = paiement?.reference || paiement?.pawapay_deposit_id || paiement?.id || fallback || '';
  return ref ? String(ref) : '—';
}

/**
 * Message d'échec compréhensible. On ne montre JAMAIS le code brut ni une
 * erreur technique PawaPay : seuls les codes publics connus sont traduits.
 */
export function paymentFailureMessage(reason?: string | null): string {
  const r = String(reason || '').trim().toUpperCase();
  if (r === 'INSUFFICIENT_BALANCE') {
    return 'Solde insuffisant. Rechargez votre compte Mobile Money puis réessayez.';
  }
  if (r === 'PAYMENT_NOT_APPROVED') {
    return "Le paiement n'a pas été approuvé sur votre téléphone. Réessayez et validez la demande.";
  }
  if (r === 'PAYER_NOT_FOUND') {
    return "Votre numéro Mobile Money n'a pas été reconnu par l'opérateur. Vérifiez votre numéro puis réessayez.";
  }
  if (r === 'EXPIRED') {
    return 'La demande de paiement a expiré. Réessayez pour recevoir une nouvelle demande.';
  }
  if (r === 'TECHNICAL_ERROR') {
    return "Le paiement n'a pas pu être vérifié. Utilisez « Vérifier le statut » avant de réessayer.";
  }
  return "Le paiement n'a pas abouti. Aucun montant n'a été débité si votre compte n'a pas été validé. Réessayez.";
}

export const PAYMENT_SUCCESS_MESSAGE = 'Votre paiement est confirmé. La commande est enregistrée.';
export const PAYMENT_PENDING_MESSAGE =
  "Votre paiement attend sa confirmation. Validez la demande sur votre téléphone si ce n'est pas déjà fait. Cet écran se met à jour automatiquement.";
export const PAYMENT_TECHNICAL_MESSAGE =
  "Une vérification est nécessaire. Le statut de votre paiement n'a pas pu être confirmé : ne relancez pas de paiement. Utilisez « Vérifier le statut ».";

export function canRetryPayment(state: PaymentUiState | null, deadlineExpired = false): boolean {
  return state === 'echoue' && !deadlineExpired;
}

export function sortHistoryNewestFirst<T extends { date: string }>(entries: T[]): T[] {
  return [...entries].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
