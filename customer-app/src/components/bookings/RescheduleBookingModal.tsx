import React, { useState } from 'react';
import { Modal, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../common/AppButton';
import { COLORS } from '../../constants/colors';
import { BookingService } from '../../services/booking.service';
import { styles } from '../../styles/bookings/RescheduleBookingModal.styles';
import type { BookingView } from '../../types/booking.types';

export type RescheduleBookingModalProps = {
  visible: boolean;
  bookingId: string | null;
  currentScheduledFor: string | null;
  onClose: () => void;
  onRescheduled: (updated: BookingView) => void;
};

const QUICK_OFFSETS_MINUTES: { label: string; minutes: number }[] = [
  { label: 'In 45 min', minutes: 45 },
  { label: 'In 2 hours', minutes: 120 },
  { label: 'In 4 hours', minutes: 240 },
  { label: 'Tomorrow', minutes: 24 * 60 },
  { label: '+2 Days', minutes: 48 * 60 },
];

const MIN_LEAD_MS = 31 * 60_000;
const MAX_AHEAD_MS = 7 * 86_400_000 - 60_000;

function clampScheduleDate(candidate: Date): Date {
  const now = Date.now();
  const minTime = now + MIN_LEAD_MS;
  const maxTime = now + MAX_AHEAD_MS;
  const clamped = Math.min(Math.max(candidate.getTime(), minTime), maxTime);
  return new Date(clamped);
}

function formatDateTime(value: Date | string | null): string {
  if (!value) return 'Not set';
  return new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const RescheduleBookingModal: React.FC<RescheduleBookingModalProps> = (
  props,
) => {
  return (
    <Modal
      visible={props.visible}
      transparent
      animationType="slide"
      onRequestClose={props.onClose}
    >
      {props.visible && props.bookingId ? (
        <RescheduleBookingContent
          bookingId={props.bookingId}
          currentScheduledFor={props.currentScheduledFor}
          onClose={props.onClose}
          onRescheduled={props.onRescheduled}
        />
      ) : null}
    </Modal>
  );
};

const RescheduleBookingContent: React.FC<{
  bookingId: string;
  currentScheduledFor: string | null;
  onClose: () => void;
  onRescheduled: (updated: BookingView) => void;
}> = ({ bookingId, currentScheduledFor, onClose, onRescheduled }) => {
  const [selectedDate, setSelectedDate] = useState<Date>(() =>
    clampScheduleDate(
      currentScheduledFor
        ? new Date(currentScheduledFor)
        : new Date(Date.now() + 60 * 60_000),
    ),
  );
  const [selectedPreset, setSelectedPreset] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shiftMinutes = (deltaMinutes: number) => {
    setSelectedPreset(null);
    setSelectedDate((prev) =>
      clampScheduleDate(new Date(prev.getTime() + deltaMinutes * 60_000)),
    );
  };

  const handleConfirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const updated = await BookingService.rescheduleBooking(
        bookingId,
        selectedDate.toISOString(),
      );
      onRescheduled(updated);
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
          <Text style={styles.title}>Reschedule Ride</Text>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Ionicons name="close" size={18} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        <Text style={styles.subtitle}>
          Pickup can be moved between 30 minutes and 7 days ahead (30 min apart from other scheduled rides).
        </Text>

        <View style={styles.currentBox}>
          <Text style={styles.currentLabel}>New Pickup Time</Text>
          <Text style={styles.currentValue}>{formatDateTime(selectedDate)}</Text>
        </View>

        <Text style={styles.sectionLabel}>Quick Presets</Text>
        <View style={styles.presetsGrid}>
          {QUICK_OFFSETS_MINUTES.map((preset) => {
            const active = selectedPreset === preset.minutes;
            return (
              <TouchableOpacity
                key={preset.label}
                style={[styles.presetChip, active && styles.presetChipActive]}
                onPress={() => {
                  setSelectedPreset(preset.minutes);
                  setSelectedDate(
                    clampScheduleDate(new Date(Date.now() + preset.minutes * 60_000)),
                  );
                }}
              >
                <Text
                  style={[styles.presetText, active && styles.presetTextActive]}
                >
                  {preset.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionLabel}>Fine-Tune Time</Text>
        <View style={styles.adjustRow}>
          <TouchableOpacity
            style={styles.adjustBtn}
            onPress={() => shiftMinutes(-30)}
          >
            <Text style={styles.adjustBtnText}>-30m</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.adjustBtn}
            onPress={() => shiftMinutes(-15)}
          >
            <Text style={styles.adjustBtnText}>-15m</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.adjustBtn}
            onPress={() => shiftMinutes(15)}
          >
            <Text style={styles.adjustBtnText}>+15m</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.adjustBtn}
            onPress={() => shiftMinutes(30)}
          >
            <Text style={styles.adjustBtnText}>+30m</Text>
          </TouchableOpacity>
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <View style={styles.actions}>
          <View style={styles.actionBtn}>
            <AppButton title="Cancel" variant="outline" onPress={onClose} />
          </View>
          <View style={styles.actionBtn}>
            <AppButton
              title={submitting ? 'Saving...' : 'Confirm Time'}
              onPress={handleConfirm}
              loading={submitting}
            />
          </View>
        </View>
      </View>
    </View>
  );
};
