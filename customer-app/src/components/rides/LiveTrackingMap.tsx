import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { styles } from './LiveTrackingMap.styles';
import type { RideStatus } from '../../types/rideState.types';

interface LiveTrackingMapProps {
  status: RideStatus;
  pickup?: { lat: number; lng: number; label?: string };
  dropoff?: { lat: number; lng: number; label?: string };
  driverLocation?: { lat: number; lng: number; headingDegrees?: number } | null;
  etaSeconds?: number;
}

export const LiveTrackingMap: React.FC<LiveTrackingMapProps> = ({
  status,
  pickup = { lat: 28.6315, lng: 77.2167, label: 'Pickup' },
  dropoff = { lat: 28.5562, lng: 77.1000, label: 'Drop' },
  driverLocation,
  etaSeconds = 300,
}) => {
  // Smooth interpolated car position (normalized 0..1 along progress)
  const carProgress = useRef(new Animated.Value(0.2)).current;
  const carRotation = useRef(new Animated.Value(45)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Pulsing Live Dot
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  // Animate car marker smoothly when driverLocation changes or trip advances
  useEffect(() => {
    let targetProgress = 0.25;

    if (status === 'DRIVER_ARRIVING') {
      targetProgress = 0.65;
    } else if (status === 'DRIVER_ARRIVED') {
      targetProgress = 0.85;
    } else if (status === 'IN_PROGRESS') {
      targetProgress = 0.5;
    }

    // Heading degrees interpolation
    const heading = driverLocation?.headingDegrees ?? (status === 'IN_PROGRESS' ? 120 : 45);

    Animated.parallel([
      Animated.timing(carProgress, {
        toValue: targetProgress,
        duration: 1200,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: false,
      }),
      Animated.timing(carRotation, {
        toValue: heading,
        duration: 800,
        easing: Easing.out(Easing.ease),
        useNativeDriver: false,
      }),
    ]).start();
  }, [status, driverLocation, carProgress, carRotation]);

  const carX = carProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [50, 260],
  });

  const carY = carProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [220, 90],
  });

  const rotateStr = carRotation.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.container}>
      {/* Map Graphic Canvas / Simulated Viewport */}
      <View style={styles.mapCanvas}>
        {/* Map Grid Pattern */}
        <View style={styles.gridBackground}>
          <svg
            width="100%"
            height="100%"
            xmlns="http://www.w3.org/2000/svg"
            style={{ position: 'absolute', width: '100%', height: '100%' } as any}
          >
            <defs>
              <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
                <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#E2E8F0" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
            {/* Route path */}
            <path
              d="M 60 230 Q 150 180 270 100"
              fill="none"
              stroke="#3B82F6"
              strokeWidth="5"
              strokeDasharray="6,4"
              strokeLinecap="round"
            />
          </svg>
        </View>

        {/* Pickup Marker (Green Pin) */}
        <View style={[styles.pickupMarker, { left: 42, top: 215 }]}>
          <View style={[styles.markerPin, { backgroundColor: '#16A34A' }]}>
            <Ionicons name="location" size={18} color="#FFFFFF" />
          </View>
          <Text style={styles.markerLabel} numberOfLines={1}>
            Pickup
          </Text>
        </View>

        {/* Dropoff Marker (Red Pin) */}
        <View style={[styles.dropMarker, { left: 252, top: 85 }]}>
          <View style={[styles.markerPin, { backgroundColor: '#DC2626' }]}>
            <Ionicons name="flag" size={18} color="#FFFFFF" />
          </View>
          <Text style={styles.markerLabel} numberOfLines={1}>
            Drop
          </Text>
        </View>

        {/* Smooth Live Animated Car Marker */}
        <Animated.View
          style={[
            styles.driverMarker,
            {
              left: carX,
              top: carY,
              transform: [{ rotate: rotateStr }],
            },
          ]}
        >
          <Ionicons name="car-sport" size={24} color="#60A5FA" />
        </Animated.View>
      </View>

      {/* Live GPS Status Pill */}
      <View style={styles.liveGpsPill}>
        <Animated.View style={[styles.liveDot, { opacity: pulseAnim }]} />
        <Text style={styles.liveText}>LIVE GPS</Text>
        <Text style={styles.networkBadge}>• Realtime</Text>
      </View>

      {/* Recenter Button */}
      <TouchableOpacity
        style={styles.recenterButton}
        onPress={() => {
          Animated.spring(carProgress, {
            toValue: 0.5,
            useNativeDriver: false,
          }).start();
        }}
        activeOpacity={0.8}
      >
        <Ionicons name="locate" size={22} color={COLORS.primary} />
      </TouchableOpacity>
    </View>
  );
};
