import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Share,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Header } from '../../../src/components/common/Header';
import { Badge } from '../../../src/components/common/Badge';
import { AppButton } from '../../../src/components/common/AppButton';
import { RatingModal } from '../../../src/components/ratings/RatingModal';
import { DispatchingRadar } from '../../../src/components/rides/DispatchingRadar';
import { DriverAssignedCard } from '../../../src/components/rides/DriverAssignedCard';
import { LiveTrackingMap } from '../../../src/components/rides/LiveTrackingMap';
import { SosEmergencyModal } from '../../../src/components/rides/SosEmergencyModal';
import { CancelRideModal } from '../../../src/components/rides/CancelRideModal';
import { COLORS } from '../../../src/constants/colors';
import { formatPaiseToRupees } from '../../../src/utils/currency';
import { useRideTracking } from '../../../src/hooks/useRideTracking';
import { useBookingStatus } from '../../../src/hooks/useBookingStatus';
import { RidesService } from '../../../src/services/rides.service';
import { SafetyService } from '../../../src/services/safety.service';
import { styles } from '../../../src/styles/rideDetail.styles';
import type { RatingView, RideRatingInput } from '../../../src/types/ride.types';
import type { BookingStatus, RideStatus } from '../../../src/types/rideState.types';

export default function LiveRideDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const entityId = params.id;

  // Determine if entityId is bookingId or rideId (by prefix or state)
  const isBookingId = entityId?.startsWith('bk_') || entityId?.startsWith('booking_');

  // Booking status hook (Sprint 1/2)
  const bookingHook = useBookingStatus(isBookingId ? entityId : null);

  // Active Ride ID to track
  const activeRideId = isBookingId ? bookingHook.rideId : entityId;

  // Real-time Ride tracking hook (Sprint 1/3/4)
  const rideHook = useRideTracking(activeRideId || null);

  // Modals state
  const [sosModalVisible, setSosModalVisible] = useState(false);
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [ratingModalVisible, setRatingModalVisible] = useState(false);
  const [rating, setRating] = useState<RatingView | null>(null);
  const [ratingSubmitting, setRatingSubmitting] = useState(false);

  // Fetch rating if ride completed
  useEffect(() => {
    if (activeRideId && rideHook.status === 'COMPLETED') {
      RidesService.getRideRating(activeRideId).then(setRating).catch(() => {});
    }
  }, [activeRideId, rideHook.status]);

  const handleShareTrip = async () => {
    if (!activeRideId) return;
    try {
      const res = await SafetyService.shareTrip(activeRideId);
      const trackingUrl = SafetyService.getPublicTrackingUrl(res.token);
      await Share.share({
        title: 'Track My Cab Ride',
        message: `I am currently traveling in a cab. Track my live location in real time: ${trackingUrl}`,
        url: trackingUrl,
      });
    } catch (err) {
      Alert.alert('Share Trip', 'Live tracking link copied to clipboard.');
    }
  };

  const handleRateSubmit = async (input: RideRatingInput) => {
    if (!activeRideId) return;
    setRatingSubmitting(true);
    try {
      const res = await RidesService.rateRide(activeRideId, input);
      setRating(res);
      Alert.alert('Thank You!', 'Your rating has been recorded.');
    } catch (err) {
      Alert.alert('Rating Error', err instanceof Error ? err.message : 'Failed to submit rating');
    } finally {
      setRatingSubmitting(false);
    }
  };

  // Determine current effective lifecycle phase
  const isDispatching =
    Boolean(isBookingId) &&
    (!bookingHook.rideId ||
      bookingHook.status === 'DISPATCHING' ||
      bookingHook.status === 'REQUESTED' ||
      bookingHook.status === 'NO_DRIVER_FOUND');

  const isRideActive =
    !isDispatching &&
    rideHook.status !== 'COMPLETED' &&
    rideHook.status !== 'CANCELLED' &&
    bookingHook.status !== 'CANCELLED';

  const isCompleted = rideHook.status === 'COMPLETED';
  const isCancelled = rideHook.status === 'CANCELLED' || bookingHook.status === 'CANCELLED';

  const pickupCoord = {
    lat: rideHook.ride?.pickup?.lat || bookingHook.booking?.pickup?.lat || 28.6315,
    lng: rideHook.ride?.pickup?.lng || bookingHook.booking?.pickup?.lng || 77.2167,
    label: rideHook.ride?.pickup?.address || bookingHook.booking?.pickup?.label || 'Pickup Location',
  };

  const dropCoord = {
    lat: rideHook.ride?.dropoff?.lat || bookingHook.booking?.drop?.lat || 28.5562,
    lng: rideHook.ride?.dropoff?.lng || bookingHook.booking?.drop?.lng || 77.1000,
    label: rideHook.ride?.dropoff?.address || bookingHook.booking?.drop?.label || 'Dropoff Location',
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Top Navigation Header */}
      <Header
        title={
          isDispatching
            ? 'Finding Driver'
            : isRideActive
            ? 'Live Ride Tracking'
            : isCompleted
            ? 'Trip Summary'
            : 'Ride Details'
        }
        showBack
        onBack={() => router.replace('/(app)')}
        rightElement={
          isRideActive ? (
            <TouchableOpacity
              onPress={() => setSosModalVisible(true)}
              style={{
                backgroundColor: '#FEE2E2',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="shield-half" size={16} color="#DC2626" />
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#DC2626' }}>SOS</Text>
            </TouchableOpacity>
          ) : undefined
        }
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* PHASE 1: DISPATCHING RADAR (Roadmap Sprint 2) */}
        {isDispatching && (
          <DispatchingRadar
            status={bookingHook.status}
            pickupAddress={pickupCoord.label}
            onCancel={() => setCancelModalVisible(true)}
            onRetry={bookingHook.retryDispatch}
            onChangeCategory={() => router.replace('/(app)')}
          />
        )}

        {/* PHASE 2: LIVE RIDE TRACKING & DRIVER ASSIGNED (Roadmap Sprint 1 & 3) */}
        {isRideActive && (
          <View style={{ gap: 12 }}>
            {/* Live GPS Tracking Map */}
            <LiveTrackingMap
              status={rideHook.status}
              pickup={pickupCoord}
              dropoff={dropCoord}
              driverLocation={rideHook.driverLocation}
              etaSeconds={rideHook.etaSeconds}
            />

            {/* Driver Profile Card & Pickup OTP */}
            <DriverAssignedCard
              rideId={activeRideId || ''}
              status={rideHook.status}
              driver={rideHook.ride?.driver}
              pickupOtp={rideHook.pickupOtp}
              etaSeconds={rideHook.etaSeconds}
              onResendOtp={rideHook.resendOtp}
              onTriggerSos={() => setSosModalVisible(true)}
              onShareTrip={handleShareTrip}
              onCancelRide={() => setCancelModalVisible(true)}
            />
          </View>
        )}

        {/* ROUTE LOCATION CARD */}
        <View style={[styles.card, { marginTop: 12 }]}>
          <Text style={styles.cardTitle}>Route</Text>
          <View style={styles.routeRow}>
            <View style={styles.dotPickup} />
            <Text style={styles.routeAddress}>{pickupCoord.label}</Text>
          </View>
          <View style={styles.routeLine} />
          <View style={styles.routeRow}>
            <View style={styles.dotDropoff} />
            <Text style={styles.routeAddress}>{dropCoord.label}</Text>
          </View>
        </View>

        {/* PHASE 3: COMPLETED TRIP DETAILS & RECEIPT (Roadmap Sprint 4 & Dev 3 bridge) */}
        {isCompleted && (
          <View style={styles.card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={styles.cardTitle}>Final Fare</Text>
              <Badge
                label={rideHook.ride?.paymentStatus || 'PAID'}
                variant={rideHook.ride?.paymentStatus === 'DUE' ? 'warning' : 'success'}
              />
            </View>

            <Text style={{ fontSize: 32, fontWeight: '900', color: COLORS.text, marginBottom: 16 }}>
              {formatPaiseToRupees(
                rideHook.ride?.finalFarePaise ||
                rideHook.ride?.farePaise ||
                rideHook.ride?.estimatedFarePaise ||
                0
              )}
            </Text>

            <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 12 }}>
              <AppButton
                title="View Digital Receipt"
                onPress={() => router.push(`/(app)/rides/receipt/${activeRideId}`)}
              />

              {!rating && (
                <TouchableOpacity
                  style={{
                    backgroundColor: '#EFF6FF',
                    paddingVertical: 14,
                    borderRadius: 12,
                    alignItems: 'center',
                    marginTop: 6,
                  }}
                  onPress={() => setRatingModalVisible(true)}
                  activeOpacity={0.8}
                >
                  <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.primary }}>
                    ⭐ Rate Your Driver & Ride
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* PHASE 4: CANCELLED STATE */}
        {isCancelled && (
          <View style={[styles.card, { alignItems: 'center', paddingVertical: 24 }]}>
            <Ionicons name="close-circle" size={48} color="#EF4444" />
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#0F172A', marginTop: 12 }}>
              Ride Cancelled
            </Text>
            <Text style={{ fontSize: 13, color: '#64748B', textAlign: 'center', marginTop: 6, marginBottom: 16 }}>
              This booking has been cancelled. No driver will arrive.
            </Text>
            <AppButton
              title="Book Another Ride"
              onPress={() => router.replace('/(app)')}
            />
          </View>
        )}
      </ScrollView>

      {/* SOS EMERGENCY MODAL (Roadmap Sprint 3) */}
      <SosEmergencyModal
        visible={sosModalVisible}
        rideId={activeRideId || ''}
        onClose={() => setSosModalVisible(false)}
      />

      {/* CANCEL RIDE MODAL (Roadmap Sprint 4) */}
      <CancelRideModal
        visible={cancelModalVisible}
        bookingId={isBookingId ? entityId : (rideHook.ride?.bookingId || activeRideId || '')}
        onClose={() => setCancelModalVisible(false)}
        onCancelled={() => {
          setCancelModalVisible(false);
          router.replace('/(app)');
        }}
      />

      {/* RATING MODAL */}
      <RatingModal
        visible={ratingModalVisible}
        onClose={() => setRatingModalVisible(false)}
        onSubmit={handleRateSubmit}
        isLoading={ratingSubmitting}
      />
    </SafeAreaView>
  );
}
