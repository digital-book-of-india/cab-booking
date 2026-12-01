import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { styles } from './DispatchingRadar.styles';
import type { BookingStatus } from '../../types/rideState.types';

interface DispatchingRadarProps {
  status: BookingStatus;
  pickupAddress?: string;
  onCancel?: () => void;
  onRetry?: () => void;
  onChangeCategory?: () => void;
}

export const DispatchingRadar: React.FC<DispatchingRadarProps> = ({
  status,
  pickupAddress,
  onCancel,
  onRetry,
  onChangeCategory,
}) => {
  const [timeLeft, setTimeLeft] = useState<number>(60);
  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;
  const ring3 = useRef(new Animated.Value(0)).current;

  // Radar pulse animation
  useEffect(() => {
    if (status === 'NO_DRIVER_FOUND') return;

    const createPulse = (anim: Animated.Value, delay: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: 2400,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      );
    };

    const pulse1 = createPulse(ring1, 0);
    const pulse2 = createPulse(ring2, 800);
    const pulse3 = createPulse(ring3, 1600);

    pulse1.start();
    pulse2.start();
    pulse3.start();

    return () => {
      pulse1.stop();
      pulse2.stop();
      pulse3.stop();
    };
  }, [ring1, ring2, ring3, status]);

  // 60-second countdown
  useEffect(() => {
    if (status === 'NO_DRIVER_FOUND') return;

    setTimeLeft(60);
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [status]);

  const isTimedOut = timeLeft === 0 || status === 'NO_DRIVER_FOUND';

  if (isTimedOut) {
    return (
      <View style={styles.container}>
        <View style={styles.noDriverCard}>
          <View style={styles.noDriverIcon}>
            <Ionicons name="alert-circle" size={36} color="#DC2626" />
          </View>
          <Text style={styles.noDriverTitle}>No Driver Found</Text>
          <Text style={styles.noDriverDesc}>
            All drivers nearby are currently busy on other rides. Would you like to retry dispatching or select another category?
          </Text>

          <View style={styles.actionsRow}>
            {onChangeCategory && (
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={onChangeCategory}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelButtonText}>Change Category</Text>
              </TouchableOpacity>
            )}

            {onRetry && (
              <TouchableOpacity
                style={styles.retryButton}
                onPress={() => {
                  setTimeLeft(60);
                  onRetry();
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.retryButtonText}>Retry Dispatch</Text>
              </TouchableOpacity>
            )}
          </View>

          {onCancel && (
            <TouchableOpacity
              style={{ marginTop: 16 }}
              onPress={onCancel}
              activeOpacity={0.7}
            >
              <Text style={{ fontSize: 13, color: '#EF4444', fontWeight: '600' }}>
                Cancel Request
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  const ringStyle = (anim: Animated.Value) => ({
    transform: [
      {
        scale: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [0.3, 1.4],
        }),
      },
    ],
    opacity: anim.interpolate({
      inputRange: [0, 0.5, 1],
      outputRange: [0.8, 0.4, 0],
    }),
  });

  return (
    <View style={styles.container}>
      {/* Animated Radar Rings */}
      <View style={styles.radarContainer}>
        <Animated.View style={[styles.radarRing, ringStyle(ring1)]} />
        <Animated.View style={[styles.radarRing, ringStyle(ring2)]} />
        <Animated.View style={[styles.radarRing, ringStyle(ring3)]} />

        <View style={styles.radarCenter}>
          <Ionicons name="car-sport" size={32} color={COLORS.primary} />
        </View>
      </View>

      <Text style={styles.title}>Finding your driver nearby...</Text>
      <Text style={styles.subtitle}>
        {pickupAddress ? `Connecting around ${pickupAddress}` : 'Broadcasting ride request to nearest drivers'}
      </Text>

      {/* 60s countdown timer badge */}
      <View style={styles.timerBadge}>
        <Ionicons name="time-outline" size={16} color="#64748B" />
        <Text style={styles.timerText}>
          Timeout in {timeLeft}s
        </Text>
      </View>

      {/* Cancel button */}
      {onCancel && (
        <View style={[styles.actionsRow, { justifyContent: 'center' }]}>
          <TouchableOpacity
            style={[styles.cancelButton, { maxWidth: 180 }]}
            onPress={onCancel}
            activeOpacity={0.8}
          >
            <Text style={styles.cancelButtonText}>Cancel Ride</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};
