import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  Share,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BookingEventsTimeline } from '../../../src/components/bookings/BookingEventsTimeline';
import { BookingStatusBadge } from '../../../src/components/bookings/BookingStatusBadge';
import { CancelBookingModal } from '../../../src/components/bookings/CancelBookingModal';
import { RescheduleBookingModal } from '../../../src/components/bookings/RescheduleBookingModal';
import { AppButton } from '../../../src/components/common/AppButton';
import { Header } from '../../../src/components/common/Header';
import { RatingModal } from '../../../src/components/ratings/RatingModal';
import { COLORS } from '../../../src/constants/colors';
import { useBookingStatusPolling } from '../../../src/hooks/useBookingStatusPolling';
import { BookingService } from '../../../src/services/booking.service';
import { QuotesService } from '../../../src/services/quotes.service';
import { RidesService } from '../../../src/services/rides.service';
import { SafetyService } from '../../../src/services/safety.service';
import { styles } from '../../../src/styles/rideDetail.styles';
import type {
  BookingDetail,
  BookingEvent,
  CancelBookingResult,
} from '../../../src/types/booking.types';
import type {
  RatingView,
  RideDetails,
  RideRatingInput,
} from '../../../src/types/ride.types';

export default function RideDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const paramId = params.id;

  const [initialBooking, setInitialBooking] = useState<BookingDetail | null>(null);
  const [ride, setRide] = useState<RideDetails | null>(null);
  const [events, setEvents] = useState<BookingEvent[]>([]);
  const [rating, setRating] = useState<RatingView | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [ratingModalVisible, setRatingModalVisible] = useState(false);
  const [ratingSubmitting, setRatingSubmitting] = useState(false);
  const [cancelModalVisible, setCancelModalVisible] = useState(false);
  const [rescheduleModalVisible, setRescheduleModalVisible] = useState(false);

  const {
    booking,
    pickupOtp,
    refreshBooking,
    setBooking,
  } = useBookingStatusPolling(initialBooking, true);

  const fetchBookingDetail = useCallback(async () => {
    if (!paramId) return;
    if (BookingService.isBookingId(paramId)) {
      const [bookingRes, eventsRes] = await Promise.all([
        BookingService.getBooking(paramId),
        BookingService.getBookingEvents(paramId).catch(() => []),
      ]);
      setInitialBooking(bookingRes);
      setBooking(bookingRes);
      setEvents(eventsRes);

      if (bookingRes.rideId) {
        const [rideRes, ratingRes] = await Promise.allSettled([
          RidesService.getRide(bookingRes.rideId),
          RidesService.getRideRating(bookingRes.rideId),
        ]);
        setRide(rideRes.status === 'fulfilled' ? rideRes.value : null);
        setRating(ratingRes.status === 'fulfilled' ? ratingRes.value : null);
      } else {
        setRide(null);
        setRating(null);
      }
      return;
    }

    const [rideData, ratingData] = await Promise.allSettled([
      RidesService.getRide(paramId),
      RidesService.getRideRating(paramId),
    ]);
    if (rideData.status === 'fulfilled') {
      setRide(rideData.value);
      const bId = rideData.value.bookingId;
      if (bId) {
        const [bookingRes, eventsRes] = await Promise.all([
          BookingService.getBooking(bId).catch(() => null),
          BookingService.getBookingEvents(bId).catch(() => []),
        ]);
        setInitialBooking(bookingRes);
        setBooking(bookingRes);
        setEvents(eventsRes);
      }
    }
    if (ratingData.status === 'fulfilled') {
      setRating(ratingData.value);
    }
  }, [paramId, setBooking]);

  const loadData = useCallback(async () => {
    if (!paramId) return;
    try {
      setLoading(true);
      await fetchBookingDetail();
    } catch (err) {
      Alert.alert(
        'Error',
        BookingService.parseError(err, 'Could not fetch booking details').message,
      );
    } finally {
      setLoading(false);
    }
  }, [paramId, fetchBookingDetail]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      fetchBookingDetail()
        .catch((err) => {
          if (active) {
            Alert.alert(
              'Error',
              BookingService.parseError(err, 'Could not fetch booking details')
                .message,
            );
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });

      return () => {
        active = false;
      };
    }, [fetchBookingDetail]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const activeBookingId = booking?.bookingId || ride?.bookingId || null;
  const activeRideId = booking?.rideId || ride?.rideId || ride?.id || null;
  const activeStatus = booking?.status || ride?.status || 'REQUESTED';

  const handleRateSubmit = async (input: RideRatingInput) => {
    if (!activeRideId) return;
    setRatingSubmitting(true);
    try {
      const res = await RidesService.rateRide(activeRideId, input);
      setRating(res);
      setRatingModalVisible(false);
      Alert.alert('Thank You!', 'Your rating has been recorded.');
    } catch (err) {
      Alert.alert(
        'Rating Error',
        err instanceof Error ? err.message : 'Failed to submit rating',
      );
    } finally {
      setRatingSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!activeRideId) return;
    try {
      await RidesService.resendPickupOtp(activeRideId);
      await refreshBooking();
      Alert.alert('Sent', 'A fresh pickup OTP has been sent.');
    } catch (err) {
      Alert.alert(
        'Error',
        BookingService.parseError(err, 'Could not resend OTP').message,
      );
    }
  };

  const handleShareTrip = async () => {
    if (!activeRideId) return;
    try {
      const res = await SafetyService.shareTrip(activeRideId);
      const trackingUrl = SafetyService.getPublicTrackingUrl(res.token);
      await Share.share({
        title: 'Track My Cab Ride',
        message: `I am riding in a cab. Track my live location in real time: ${trackingUrl}`,
        url: trackingUrl,
      });
    } catch (err) {
      Alert.alert(
        'Share Error',
        err instanceof Error ? err.message : 'Could not generate live tracking link',
      );
    }
  };

  const handleTriggerSos = () => {
    if (!activeRideId) return;
    Alert.alert(
      'Trigger Emergency SOS?',
      'This will alert our 24/7 Safety Operations Desk and send an SMS with your live GPS location to your emergency contacts.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Trigger SOS Alert',
          style: 'destructive',
          onPress: async () => {
            try {
              await SafetyService.triggerSos(
                activeRideId,
                'Rider triggered emergency SOS',
              );
              Alert.alert(
                'SOS Alert Dispatched',
                'Safety operations team and your emergency contacts have been alerted.',
              );
            } catch (err) {
              Alert.alert(
                'SOS Error',
                err instanceof Error
                  ? err.message
                  : 'Could not trigger SOS. Please dial 112 immediately.',
              );
            }
          },
        },
      ],
    );
  };

  const handleCancelled = async (result: CancelBookingResult) => {
    setCancelModalVisible(false);
    await loadData();
    if (result.fee && result.fee.amountPaise > 0) {
      Alert.alert(
        'Booking Cancelled',
        `A cancellation fee of ${QuotesService.formatPaise(
          result.fee.amountPaise,
        )} is due.`,
      );
    } else {
      Alert.alert('Booking Cancelled', 'Your booking has been cancelled.');
    }
  };

  const handleRescheduled = async () => {
    setRescheduleModalVisible(false);
    await loadData();
    Alert.alert('Rescheduled', 'Your scheduled pickup time has been updated.');
  };

  if (loading || (!booking && !ride)) {
    return (
      <SafeAreaView style={styles.container}>
        <Header title="Booking Details" showBack />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const displayId = activeBookingId || activeRideId || '';
  const isCompleted = activeStatus === 'COMPLETED';
  const isCancelled = activeStatus === 'CANCELLED';
  const isScheduled = activeStatus === 'SCHEDULED';
  const canCancel = BookingService.canCancelStatus(activeStatus as any);
  const effectiveOtp = pickupOtp || ride?.pickupOtp || null;

  const pickupAddress =
    booking?.pickup.label || ride?.pickup?.address || ride?.pickupLabel || 'Pickup location';
  const dropAddress =
    booking?.drop.label ||
    (booking?.tripKind === 'RENTAL' ? 'Hourly Rental' : null) ||
    ride?.dropoff?.address ||
    ride?.dropLabel ||
    'Dropoff location';

  const driverCard = booking?.driver;
  const legacyDriver = ride?.driver;
  const driverName = driverCard?.firstName || legacyDriver?.name || null;
  const driverVehicleText = driverCard?.vehicle
    ? [
        driverCard.vehicle.color,
        driverCard.vehicle.make,
        driverCard.vehicle.model,
        driverCard.vehicle.registrationNumber,
      ]
        .filter(Boolean)
        .join(' • ')
    : legacyDriver?.vehicle
    ? `${legacyDriver.vehicle.color} ${legacyDriver.vehicle.make} ${legacyDriver.vehicle.model} • ${legacyDriver.vehicle.plateNumber}`
    : null;
  const driverRatingValue =
    driverCard?.rating?.average ?? legacyDriver?.rating ?? null;

  const displayedFarePaise =
    booking?.finalFarePaise ??
    booking?.estimatedFarePaise ??
    ride?.finalFarePaise ??
    ride?.estimatedFarePaise ??
    ride?.farePaise ??
    0;

  return (
    <SafeAreaView style={styles.container}>
      <Header
        title={`Booking #${displayId.slice(-6).toUpperCase()}`}
        showBack
        rightElement={<BookingStatusBadge status={activeStatus} />}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {effectiveOtp && !isCompleted && !isCancelled ? (
          <View style={styles.otpBanner}>
            <View>
              <Text style={styles.otpText}>Share OTP with driver</Text>
              <Text style={styles.otpCode}>{effectiveOtp}</Text>
            </View>
            <TouchableOpacity onPress={handleResendOtp}>
              <Ionicons name="refresh" size={20} color="#92400E" />
            </TouchableOpacity>
          </View>
        ) : null}

        {isScheduled && booking?.scheduledFor ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Scheduled Pickup</Text>
            <Text style={styles.routeAddress}>
              {new Date(booking.scheduledFor).toLocaleString('en-IN', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Route Information</Text>

          <View style={styles.routeRow}>
            <View style={styles.dotPickup} />
            <View style={{ flex: 1 }}>
              <Text style={styles.routeLabel}>Pickup Point</Text>
              <Text style={styles.routeAddress}>{pickupAddress}</Text>
              {booking?.pickup.contactName || booking?.pickup.contactPhone ? (
                <Text style={styles.breakdownLabel}>
                  {[booking.pickup.contactName, booking.pickup.contactPhone]
                    .filter(Boolean)
                    .join(' • ')}
                </Text>
              ) : null}
            </View>
          </View>

          {(booking?.stops ?? []).map((stop, idx) => (
            <React.Fragment key={`stop-${idx}`}>
              <View style={styles.routeLine} />
              <View style={styles.routeRow}>
                <View style={styles.dotDropoff} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.routeLabel}>Stop {idx + 1}</Text>
                  <Text style={styles.routeAddress}>
                    {stop.label || `${stop.lat.toFixed(4)}, ${stop.lng.toFixed(4)}`}
                  </Text>
                </View>
              </View>
            </React.Fragment>
          ))}

          <View style={styles.routeLine} />

          <View style={styles.routeRow}>
            <View style={styles.dotDropoff} />
            <View style={{ flex: 1 }}>
              <Text style={styles.routeLabel}>Dropoff Point</Text>
              <Text style={styles.routeAddress}>{dropAddress}</Text>
            </View>
          </View>
        </View>

        {driverName ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Driver & Vehicle</Text>
            <View style={styles.driverRow}>
              <View style={styles.driverAvatar}>
                <Ionicons name="person" size={28} color={COLORS.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.driverName}>{driverName}</Text>
                {driverVehicleText ? (
                  <Text style={styles.driverVehicle}>{driverVehicleText}</Text>
                ) : null}
              </View>
              {driverRatingValue !== null ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                  <Ionicons name="star" size={16} color="#F59E0B" />
                  <Text style={{ fontWeight: '700', fontSize: 14 }}>
                    {driverRatingValue.toFixed(1)}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Fare & Payment</Text>

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Ride Type</Text>
            <Text style={styles.breakdownValue}>
              {booking ? `${booking.tripKind} • ${booking.rideType}` : 'CITY'}
            </Text>
          </View>

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Payment Method</Text>
            <Text style={styles.breakdownValue}>
              {booking?.paymentMethod || ride?.paymentMethod || '—'}
            </Text>
          </View>

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Payment Status</Text>
            <Text style={styles.breakdownValue}>
              {booking?.paymentStatus || ride?.paymentStatus || 'NOT_DUE'}
            </Text>
          </View>

          {booking?.coupon ? (
            <View style={styles.breakdownRow}>
              <Text style={[styles.breakdownLabel, { color: COLORS.success }]}>
                Coupon ({booking.coupon.code})
              </Text>
              <Text style={[styles.breakdownValue, { color: COLORS.success }]}>
                -
                {QuotesService.formatPaise(
                  booking.discountPaise ?? booking.coupon.estimatedDiscountPaise,
                )}
              </Text>
            </View>
          ) : null}

          {booking?.fee ? (
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>
                {booking.fee.type === 'NO_SHOW' ? 'No-show fee' : 'Cancellation fee'} (
                {booking.fee.status})
              </Text>
              <Text style={styles.breakdownValue}>
                {QuotesService.formatPaise(booking.fee.amountPaise)}
              </Text>
            </View>
          ) : null}

          {booking?.notes ? (
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Driver Note</Text>
              <Text style={styles.breakdownValue}>{booking.notes}</Text>
            </View>
          ) : null}

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>
              {booking?.finalFarePaise !== null && booking?.finalFarePaise !== undefined
                ? 'Final Fare'
                : 'Estimated Fare'}
            </Text>
            <Text style={styles.totalValue}>
              {QuotesService.formatPaise(displayedFarePaise)}
            </Text>
          </View>
        </View>

        <BookingEventsTimeline events={events} />

        {rating ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Your Review</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 6 }}>
              {[1, 2, 3, 4, 5].map((s) => (
                <Ionicons
                  key={s}
                  name={s <= rating.stars ? 'star' : 'star-outline'}
                  size={20}
                  color={s <= rating.stars ? '#F59E0B' : COLORS.disabled}
                />
              ))}
            </View>
            {rating.comment ? (
              <Text style={{ color: COLORS.text, fontSize: 14 }}>
                {`"${rating.comment}"`}
              </Text>
            ) : null}
          </View>
        ) : null}

        <View style={styles.actionsRow}>
          {isScheduled && activeBookingId ? (
            <AppButton
              title="Reschedule Pickup"
              variant="outline"
              onPress={() => setRescheduleModalVisible(true)}
            />
          ) : null}

          {canCancel && activeBookingId ? (
            <AppButton
              title="Cancel Booking"
              onPress={() => setCancelModalVisible(true)}
              style={{ backgroundColor: COLORS.error }}
            />
          ) : null}

          {activeRideId && !isCompleted && !isCancelled && activeStatus !== 'NO_DRIVER_FOUND' && activeStatus !== 'SCHEDULED' ? (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <AppButton
                  title="Share Live Trip"
                  variant="outline"
                  onPress={handleShareTrip}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppButton
                  title="SOS Alert"
                  onPress={handleTriggerSos}
                  style={{ backgroundColor: '#DC2626' }}
                />
              </View>
            </View>
          ) : null}

          {isCompleted && activeRideId ? (
            <>
              <AppButton
                title="View Official Receipt"
                variant="outline"
                onPress={() =>
                  router.push({
                    pathname: '/(app)/rides/receipt/[id]',
                    params: { id: activeRideId },
                  })
                }
              />

              {!rating ? (
                <AppButton
                  title="Rate This Ride"
                  onPress={() => setRatingModalVisible(true)}
                />
              ) : null}
            </>
          ) : null}

          <AppButton
            title="Need Help with this Booking?"
            variant="outline"
            onPress={() =>
              router.push({
                pathname: '/(app)/support',
                params: { rideId: activeBookingId || activeRideId || '' },
              })
            }
          />
        </View>
      </ScrollView>

      <RatingModal
        visible={ratingModalVisible}
        onClose={() => setRatingModalVisible(false)}
        onSubmit={handleRateSubmit}
        isLoading={ratingSubmitting}
      />

      <CancelBookingModal
        visible={cancelModalVisible}
        bookingId={activeBookingId}
        onClose={() => setCancelModalVisible(false)}
        onCancelled={handleCancelled}
      />

      <RescheduleBookingModal
        visible={rescheduleModalVisible}
        bookingId={activeBookingId}
        currentScheduledFor={booking?.scheduledFor ?? null}
        onClose={() => setRescheduleModalVisible(false)}
        onRescheduled={handleRescheduled}
      />
    </SafeAreaView>
  );
}
