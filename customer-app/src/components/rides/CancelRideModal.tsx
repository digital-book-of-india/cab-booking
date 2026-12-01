import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { RidesService } from '../../services/rides.service';
import { styles } from './CancelRideModal.styles';

interface CancelRideModalProps {
  visible: boolean;
  bookingId: string;
  onClose: () => void;
  onCancelled: () => void;
}

const CANCELLATION_REASONS = [
  { code: 'DRIVER_DELAYED', label: 'Driver is taking too long / not moving' },
  { code: 'CHANGE_OF_PLANS', label: 'My plans have changed' },
  { code: 'WRONG_PICKUP_LOCATION', label: 'Selected wrong pickup location' },
  { code: 'BOOKED_ANOTHER_CAB', label: 'Booked another cab' },
  { code: 'OTHER', label: 'Other reason' },
];

export const CancelRideModal: React.FC<CancelRideModalProps> = ({
  visible,
  bookingId,
  onClose,
  onCancelled,
}) => {
  const [selectedReason, setSelectedReason] = useState<string>('DRIVER_DELAYED');
  const [loading, setLoading] = useState<boolean>(false);

  const handleConfirmCancel = async () => {
    if (!bookingId || loading) return;
    try {
      setLoading(true);
      await RidesService.cancelBooking(bookingId, selectedReason);
      Alert.alert('Ride Cancelled', 'Your booking has been cancelled successfully.');
      onCancelled();
    } catch (err) {
      Alert.alert('Cancellation Error', err instanceof Error ? err.message : 'Failed to cancel booking');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Cancel Ride?</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={24} color="#64748B" />
            </TouchableOpacity>
          </View>

          <Text style={styles.subtitle}>
            Please select why you want to cancel your ride:
          </Text>

          {/* Cancellation Policy Notice */}
          <View style={styles.policyCard}>
            <Ionicons name="information-circle" size={20} color="#D97706" />
            <Text style={styles.policyText}>
              Free cancellation is allowed within 3 minutes of driver assignment. After that, a standard cancellation fee of ₹50 may apply.
            </Text>
          </View>

          {/* Reasons Selector */}
          <Text style={styles.reasonsTitle}>Reason for cancellation</Text>
          {CANCELLATION_REASONS.map((r) => {
            const isSelected = selectedReason === r.code;
            return (
              <TouchableOpacity
                key={r.code}
                style={[styles.reasonItem, isSelected && styles.reasonItemSelected]}
                onPress={() => setSelectedReason(r.code)}
                activeOpacity={0.7}
              >
                <Text style={[styles.reasonText, isSelected && styles.reasonTextSelected]}>
                  {r.label}
                </Text>
                <Ionicons
                  name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                  size={18}
                  color={isSelected ? COLORS.primary : '#94A3B8'}
                />
              </TouchableOpacity>
            );
          })}

          {/* Action Buttons */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.keepRideBtn}
              onPress={onClose}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Text style={styles.keepRideText}>Keep Ride</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.confirmCancelBtn}
              onPress={handleConfirmCancel}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.confirmCancelText}>Cancel Ride</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};
