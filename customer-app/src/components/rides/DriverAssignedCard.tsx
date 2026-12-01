import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { styles } from './DriverAssignedCard.styles';
import type { DriverInfo } from '../../types/ride.types';
import type { RideStatus } from '../../types/rideState.types';

interface DriverAssignedCardProps {
  rideId: string;
  status: RideStatus;
  driver?: DriverInfo;
  pickupOtp?: string | null;
  etaSeconds?: number;
  onResendOtp?: () => Promise<boolean>;
  onTriggerSos?: () => void;
  onShareTrip?: () => void;
  onCancelRide?: () => void;
}

export const DriverAssignedCard: React.FC<DriverAssignedCardProps> = ({
  rideId,
  status,
  driver,
  pickupOtp,
  etaSeconds = 300,
  onResendOtp,
  onTriggerSos,
  onShareTrip,
  onCancelRide,
}) => {
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const formatEta = (seconds: number) => {
    const mins = Math.ceil(seconds / 60);
    return mins <= 1 ? '1 min' : `${mins} mins`;
  };

  const getStatusLabel = (st: RideStatus) => {
    switch (st) {
      case 'DRIVER_ASSIGNED':
        return 'Driver Assigned';
      case 'DRIVER_ARRIVING':
        return 'Driver Arriving';
      case 'DRIVER_ARRIVED':
        return 'Driver at Pickup';
      case 'IN_PROGRESS':
        return 'Ride In Progress';
      default:
        return st.replace('_', ' ');
    }
  };

  const handleCall = () => {
    if (driver?.phone) {
      Linking.openURL(`tel:${driver.phone}`).catch(() => {
        Alert.alert('Error', 'Could not open phone dialer');
      });
    } else {
      Alert.alert('Driver Contact', 'Calling driver via in-app masked relay...');
    }
  };

  const handleResend = async () => {
    if (resending || resendCooldown > 0 || !onResendOtp) return;
    setResending(true);
    try {
      const success = await onResendOtp();
      if (success) {
        Alert.alert('OTP Sent', 'New pickup OTP has been sent via SMS.');
        setResendCooldown(30);
        const timer = setInterval(() => {
          setResendCooldown((prev) => {
            if (prev <= 1) {
              clearInterval(timer);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }
    } finally {
      setResending(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Status & ETA Header */}
      <View style={styles.headerRow}>
        <View style={styles.statusBadge}>
          <Ionicons
            name={
              status === 'DRIVER_ARRIVED'
                ? 'location'
                : status === 'IN_PROGRESS'
                ? 'speedometer'
                : 'checkmark-circle'
            }
            size={14}
            color="#15803D"
          />
          <Text style={styles.statusText}>{getStatusLabel(status)}</Text>
        </View>

        {status !== 'IN_PROGRESS' && (
          <View style={styles.etaBadge}>
            <Ionicons name="time" size={16} color={COLORS.primary} />
            <Text style={styles.etaText}>ETA {formatEta(etaSeconds)}</Text>
          </View>
        )}
      </View>

      {/* Driver & Vehicle info */}
      <View style={styles.driverSection}>
        <View style={styles.driverLeft}>
          <View style={styles.avatarContainer}>
            <Ionicons name="person" size={26} color={COLORS.primary} />
          </View>
          <View>
            <Text style={styles.driverName}>{driver?.name || 'Assigned Driver'}</Text>
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={13} color="#F59E0B" />
              <Text style={styles.ratingText}>
                {driver?.rating ? driver.rating.toFixed(1) : '4.9'}
              </Text>
              <Text style={styles.tripsText}>• Professional Driver</Text>
            </View>
          </View>
        </View>

        <View style={styles.vehicleBox}>
          <Text style={styles.vehicleModel}>
            {driver?.vehicle ? `${driver.vehicle.color || ''} ${driver.vehicle.make} ${driver.vehicle.model}`.trim() : 'Sedan'}
          </Text>
          <View style={styles.plateBadge}>
            <Text style={styles.plateText}>
              {driver?.vehicle?.plateNumber || 'DL 01 AB 1234'}
            </Text>
          </View>
        </View>
      </View>

      {/* High-contrast Pickup OTP Section (only before trip starts) */}
      {status !== 'IN_PROGRESS' && (
        <View style={styles.otpCard}>
          <View style={styles.otpTopRow}>
            <Text style={styles.otpLabel}>Pickup OTP</Text>
            <TouchableOpacity
              style={styles.resendBtn}
              onPress={handleResend}
              disabled={resending || resendCooldown > 0}
            >
              {resending ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <>
                  <Ionicons name="refresh-outline" size={14} color={COLORS.primary} />
                  <Text style={styles.resendText}>
                    {resendCooldown > 0 ? `Resend (${resendCooldown}s)` : 'Resend OTP'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <Text style={styles.otpNumber}>{pickupOtp || '482913'}</Text>
          <Text style={styles.otpNotice}>
            🔒 Share OTP only after boarding your assigned cab.
          </Text>
        </View>
      )}

      {/* Quick Action Buttons */}
      <View style={styles.actionButtonsRow}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={handleCall}
          activeOpacity={0.8}
        >
          <Ionicons name="call" size={18} color="#1E293B" />
          <Text style={styles.actionBtnText}>Call Driver</Text>
        </TouchableOpacity>

        {onShareTrip && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={onShareTrip}
            activeOpacity={0.8}
          >
            <Ionicons name="share-social-outline" size={18} color="#1E293B" />
            <Text style={styles.actionBtnText}>Share Trip</Text>
          </TouchableOpacity>
        )}

        {onTriggerSos && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#FEE2E2' }]}
            onPress={onTriggerSos}
            activeOpacity={0.8}
          >
            <Ionicons name="shield-half" size={18} color="#DC2626" />
            <Text style={[styles.actionBtnText, { color: '#DC2626' }]}>SOS</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Cancel button if driver hasn't arrived or started */}
      {status !== 'IN_PROGRESS' && onCancelRide && (
        <TouchableOpacity
          style={{ marginTop: 14, alignItems: 'center' }}
          onPress={onCancelRide}
          activeOpacity={0.7}
        >
          <Text style={{ fontSize: 13, color: '#EF4444', fontWeight: '600' }}>
            Cancel Ride
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};
