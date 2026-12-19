import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { CheckCircle2, Clock, RefreshCw, Smartphone, X, XCircle } from 'lucide-react-native';

import { ThemedText } from '@/components/themed-text';
import { LUCIDE_STROKE } from '@/constants/icons';
import { useAppColors } from '@/hooks/use-app-colors';
import {
  PAYMENT_PENDING_MESSAGE,
  PAYMENT_SUCCESS_MESSAGE,
  PAYMENT_TECHNICAL_MESSAGE,
  paymentFailureMessage,
  type PaymentUiState,
} from '@/lib/payment-flow';

type Props = {
  visible: boolean;
  state: PaymentUiState | null;
  amountLabel: string;
  operatorLabel: string;
  reference: string;
  failureReason?: string | null;
  deadlineExpired?: boolean;
  onRetry?: () => void;
  onVerify?: () => void;
  onClose?: () => void;
  retrying?: boolean;
  verifying?: boolean;
};

export function PaymentStatusModal({
  visible,
  state,
  amountLabel,
  operatorLabel,
  reference,
  failureReason,
  deadlineExpired,
  onRetry,
  onVerify,
  onClose,
  retrying,
  verifying,
}: Props) {
  const colors = useAppColors();
  const [show, setShow] = useState(visible);

  useEffect(() => {
    setShow(visible);
  }, [visible]);

  if (!state) return null;

  const title =
    state === 'initialisation'
      ? 'Initialisation du paiement'
      : state === 'reussi'
        ? 'Paiement réussi'
        : state === 'echoue'
          ? 'Paiement échoué'
          : state === 'erreur_technique'
            ? 'Vérification nécessaire'
            : 'Paiement en attente';

  const message =
    state === 'initialisation'
      ? 'Création de la transaction en cours. Patientez.'
      : state === 'reussi'
        ? PAYMENT_SUCCESS_MESSAGE
        : state === 'echoue'
          ? paymentFailureMessage(failureReason)
          : state === 'erreur_technique'
            ? PAYMENT_TECHNICAL_MESSAGE
            : PAYMENT_PENDING_MESSAGE;

  const icon =
    state === 'reussi' ? (
      <CheckCircle2 size={48} color={colors.success} strokeWidth={LUCIDE_STROKE} />
    ) : state === 'echoue' ? (
      <XCircle size={48} color={colors.error} strokeWidth={LUCIDE_STROKE} />
    ) : state === 'erreur_technique' ? (
      <RefreshCw size={48} color={colors.warning} strokeWidth={LUCIDE_STROKE} />
    ) : state === 'initialisation' ? (
      <ActivityIndicator size="large" color={colors.primary} />
    ) : (
      <Clock size={48} color={colors.warning} strokeWidth={LUCIDE_STROKE} />
    );

  return (
    <Modal visible={show} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.head}>
            <ThemedText style={[styles.title, { color: colors.text }]}>{title}</ThemedText>
            {onClose ? (
              <Pressable onPress={onClose} hitSlop={8}>
                <X size={22} color={colors.textMuted} strokeWidth={LUCIDE_STROKE} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.iconWrap}>{icon}</View>
          <ThemedText style={[styles.message, { color: colors.textMuted }]}>{message}</ThemedText>

          <View style={[styles.details, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
            <View style={styles.detailRow}>
              <ThemedText style={[styles.detailLabel, { color: colors.textMuted }]}>Montant</ThemedText>
              <ThemedText style={[styles.detailValue, { color: colors.text }]}>{amountLabel}</ThemedText>
            </View>
            <View style={styles.detailRow}>
              <ThemedText style={[styles.detailLabel, { color: colors.textMuted }]}>Opérateur</ThemedText>
              <ThemedText style={[styles.detailValue, { color: colors.text }]}>{operatorLabel}</ThemedText>
            </View>
            <View style={styles.detailRow}>
              <ThemedText style={[styles.detailLabel, { color: colors.textMuted }]}>Référence</ThemedText>
              <ThemedText style={[styles.detailValue, { color: colors.text }]} numberOfLines={1}>
                {reference}
              </ThemedText>
            </View>
          </View>

          <View style={styles.actions}>
            {state === 'echoue' && onRetry ? (
              <Pressable
                style={[styles.primary, { backgroundColor: colors.primary, opacity: retrying || deadlineExpired ? 0.5 : 1 }]}
                onPress={onRetry}
                disabled={retrying || deadlineExpired}>
                {retrying ? (
                  <ActivityIndicator color={colors.onPrimary} />
                ) : (
                  <ThemedText style={[styles.primaryText, { color: colors.onPrimary }]}>
                    {deadlineExpired ? 'Délai expiré' : 'Réessayer le paiement'}
                  </ThemedText>
                )}
              </Pressable>
            ) : null}

            {state === 'erreur_technique' && onVerify ? (
              <Pressable
                style={[styles.primary, { backgroundColor: colors.primary, opacity: verifying ? 0.5 : 1 }]}
                onPress={onVerify}
                disabled={verifying}>
                {verifying ? (
                  <ActivityIndicator color={colors.onPrimary} />
                ) : (
                  <ThemedText style={[styles.primaryText, { color: colors.onPrimary }]}>Vérifier le statut</ThemedText>
                )}
              </Pressable>
            ) : null}

            {state === 'en_attente' && onVerify ? (
              <Pressable
                style={[styles.secondary, { borderColor: colors.border }]}
                onPress={onVerify}
                disabled={verifying}>
                <ThemedText style={[styles.secondaryText, { color: colors.text }]}>
                  {verifying ? 'Vérification…' : 'Vérifier le statut'}
                </ThemedText>
              </Pressable>
            ) : null}

            {onClose ? (
              <Pressable style={styles.closeBtn} onPress={onClose}>
                <ThemedText style={[styles.closeText, { color: colors.textMuted }]}>Fermer</ThemedText>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: { fontSize: 18, fontWeight: '800' },
  iconWrap: { alignItems: 'center', marginVertical: 12 },
  message: { fontSize: 14, lineHeight: 20, textAlign: 'center', marginBottom: 16 },
  details: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 8,
    marginBottom: 16,
  },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  detailLabel: { fontSize: 13 },
  detailValue: { fontSize: 13, fontWeight: '700', flex: 1, textAlign: 'right' },
  actions: { gap: 10 },
  primary: {
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontSize: 15, fontWeight: '800' },
  secondary: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { fontSize: 14, fontWeight: '700' },
  closeBtn: { alignItems: 'center', paddingVertical: 8 },
  closeText: { fontSize: 13 },
});
