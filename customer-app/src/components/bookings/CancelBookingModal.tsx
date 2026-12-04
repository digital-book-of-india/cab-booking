import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../common/AppButton';
import { COLORS } from '../../constants/colors';
import {
  BookingService,
  CUSTOMER_CANCEL_REASONS,
} from '../../services/booking.service';
import { QuotesService } from '../../services/quotes.service';
import { styles } from '../../styles/bookings/CancelBookingModal.styles';
import type {
  CancelBookingResult,
  CancelPreview,
  CustomerCancelReasonCode,
} from '../../types/booking.types';

export type CancelBookingModalProps = {
  visible: boolean;
  bookingId: string | null;
  onClose: () => void;
  onCancelled: (result: CancelBookingResult) => void;
};

function describePreviewReason(preview: CancelPreview): string {
  if (preview.feePaise > 0) {
    return 'Free cancellation window has ended.';
  }
  if (preview.reason === 'WITHIN_FREE_WINDOW' && preview.freeUntil) {
    const until = new Date(preview.freeUntil).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `Free cancellation available until ${until}.`;
  }
  if (preview.reason === 'DRIVER_NOT_MOVING') {
    return 'Driver has not started moving yet.';
  }
  return 'No cancellation fee applies right now.';
}

export const CancelBookingModal: React.FC<CancelBookingModalProps> = (props) => {
  return (
    <Modal
      visible={props.visible}
      transparent
      animationType="slide"
      onRequestClose={props.onClose}
    >
      {props.visible && props.bookingId ? (
        <CancelBookingContent
          bookingId={props.bookingId}
          onClose={props.onClose}
          onCancelled={props.onCancelled}
        />
      ) : null}
    </Modal>
  );
};

const CancelBookingContent: React.FC<{
  bookingId: string;
  onClose: () => void;
  onCancelled: (result: CancelBookingResult) => void;
}> = ({ bookingId, onClose, onCancelled }) => {
  const [preview, setPreview] = useState<CancelPreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [reasonCode, setReasonCode] =
    useState<CustomerCancelReasonCode>('CHANGED_MIND');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    BookingService.getCancelPreview(bookingId)
      .then((data) => {
        if (!cancelled) setPreview(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setPreview(null);
          setError(BookingService.parseError(err).message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingPreview(false);
      });

    return () => {
      cancelled = true;
    };
  }, [bookingId]);

  const handleConfirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const result = await BookingService.cancelBooking(bookingId, {
        reasonCode,
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      onCancelled(result);
    } catch (err) {
      setError(BookingService.parseError(err).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.overlay}>
      <View style={styles.sheet}>
        <View style={styles.header}>
          <Text style={styles.title}>Cancel Booking</Text>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Ionicons name="close" size={18} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false}>
          {loadingPreview ? (
            <View style={{ paddingVertical: 24, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={COLORS.primary} />
            </View>
          ) : preview ? (
            <View
              style={[
                styles.feeBanner,
                preview.feePaise > 0 ? styles.feeBannerPaid : styles.feeBannerFree,
              ]}
            >
              <Ionicons
                name={
                  preview.feePaise > 0
                    ? 'alert-circle-outline'
                    : 'checkmark-circle-outline'
                }
                size={22}
                color={preview.feePaise > 0 ? COLORS.warning : COLORS.success}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.feeBannerTitle}>
                  {preview.feePaise > 0
                    ? `Cancellation fee: ${QuotesService.formatPaise(
                        preview.feePaise,
                        preview.currency,
                      )}`
                    : 'Free cancellation'}
                </Text>
                <Text style={styles.feeBannerSub}>
                  {preview.canCancel
                    ? describePreviewReason(preview)
                    : 'This booking can no longer be cancelled.'}
                </Text>
              </View>
            </View>
          ) : null}

          <Text style={styles.sectionLabel}>Reason for cancelling</Text>
          {CUSTOMER_CANCEL_REASONS.map((item) => {
            const selected = reasonCode === item.code;
            return (
              <TouchableOpacity
                key={item.code}
                style={[styles.reasonOption, selected && styles.reasonOptionActive]}
                onPress={() => setReasonCode(item.code)}
                activeOpacity={0.75}
              >
                <Text style={styles.reasonText}>{item.label}</Text>
                <Ionicons
                  name={selected ? 'radio-button-on' : 'radio-button-off'}
                  size={18}
                  color={selected ? COLORS.primary : COLORS.textSecondary}
                />
              </TouchableOpacity>
            );
          })}

          <TextInput
            style={styles.noteInput}
            value={note}
            onChangeText={setNote}
            placeholder="Optional note (max 300 chars)"
            placeholderTextColor={COLORS.textSecondary}
            maxLength={300}
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <View style={styles.actions}>
            <View style={styles.actionBtn}>
              <AppButton title="Keep Ride" variant="outline" onPress={onClose} />
            </View>
            <View style={styles.actionBtn}>
              <AppButton
                title={submitting ? 'Cancelling...' : 'Confirm Cancel'}
                onPress={handleConfirm}
                loading={submitting}
                disabled={loadingPreview || preview?.canCancel === false}
                style={{ backgroundColor: COLORS.error }}
              />
            </View>
          </View>
        </ScrollView>
      </View>
    </View>
  );
};
