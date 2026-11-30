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
import { AppButton } from '../../../src/components/common/AppButton';
import { Badge } from '../../../src/components/common/Badge';
import { Header } from '../../../src/components/common/Header';
import { RatingModal } from '../../../src/components/ratings/RatingModal';
import {
  CashCollectionConfirmModal,
  FareBreakdownModal,
  RazorpayCheckoutModal,
} from '../../../src/components/payment';
import { COLORS } from '../../../src/constants/colors';
import { APP_CONFIG } from '../../../src/constants/config';
import { RidesService } from '../../../src/services/rides.service';
import { SafetyService } from '../../../src/services/safety.service';
import { styles } from '../../../src/styles/rideDetail.styles';
import type { RatingView, RideDetails, RideRatingInput } from '../../../src/types/ride.types';

export default function RideDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const rideId = params.id;

  const [ride, setRide] = useState<RideDetails | null>(null);
  const [rating, setRating] = useState<RatingView | null>(null);
  const [loading, setLoading] = useState(true);
  const [ratingModalVisible, setRatingModalVisible] = useState(false);
  const [ratingSubmitting, setRatingSubmitting] = useState(false);
  const [fareModalVisible, setFareModalVisible] = useState(false);
  const [cashConfirmVisible, setCashConfirmVisible] = useState(false);
  const [razorpayModalVisible, setRazorpayModalVisible] = useState(false);
  const [customerCashConfirmed, setCustomerCashConfirmed] = useState(false);
  const [confirmedCashPaise, setConfirmedCashPaise] = useState<number | undefined>(undefined);

  const loadRide = useCallback(async () => {
    if (!rideId) return;
    try {
      setLoading(true);
      const [rideData, ratingData] = await Promise.allSettled([
        RidesService.getRide(rideId),
        RidesService.getRideRating(rideId),
      ]);

      if (rideData.status === 'fulfilled') {
        setRide(rideData.value);
        const cashConfirmation = (rideData.value as any).customerCashConfirmation;
        if (cashConfirmation) {
          setCustomerCashConfirmed(true);
          setConfirmedCashPaise(cashConfirmation.amountPaise);
        }
      }
      if (ratingData.status === 'fulfilled') {
        setRating(ratingData.value);
      }
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not fetch ride details');
    } finally {
      setLoading(false);
    }
  }, [rideId]);

  useEffect(() => {
    loadRide();
  }, [loadRide]);

  const handleRateSubmit = async (input: RideRatingInput) => {
    if (!rideId) return;
    setRatingSubmitting(true);
    try {
      const res = await RidesService.rateRide(rideId, {
        stars: input.stars,
        comment: input.comment,
        tags: input.tags,
      });
      setRating(res);
      if (input.tipPaise && input.tipPaise > 0) {
        try {
          await RidesService.tipRide(rideId, input.tipPaise);
        } catch {
          // tip is optional
        }
      }
      Alert.alert('Thank You!', 'Your rating has been recorded.');
    } catch (err) {
      Alert.alert('Rating Error', err instanceof Error ? err.message : 'Failed to submit rating');
    } finally {
      setRatingSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!rideId) return;
    try {
      await RidesService.resendPickupOtp(rideId);
      Alert.alert('Sent', 'Pickup OTP has been resent via SMS.');
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Could not resend OTP');
    }
  };

  const handleShareTrip = async () => {
    if (!rideId) return;
    try {
      const res = await SafetyService.shareTrip(rideId);
      const trackingUrl = SafetyService.getPublicTrackingUrl(res.token);
      await Share.share({
        title: 'Track My Cab Ride',
        message: `I am riding in a cab. Track my live location in real time: ${trackingUrl}`,
        url: trackingUrl,
      });
    } catch (err) {
      Alert.alert('Share Error', err instanceof Error ? err.message : 'Could not generate live tracking link');
    }
  };

  const handleTriggerSos = () => {
    if (!rideId) return;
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
              await SafetyService.triggerSos(rideId, 'Rider triggered emergency SOS');
              Alert.alert('🚨 SOS Alert Dispatched', 'Safety operations team and your emergency contacts have been alerted.');
            } catch (err) {
              Alert.alert('SOS Error', err instanceof Error ? err.message : 'Could not trigger SOS. Please dial 112 immediately.');
            }
          },
        },
      ]
    );
  };

  if (loading || !ride) {
    return (
      <SafeAreaView style={styles.container}>
        <Header title="Trip Details" showBack />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const breakdown = ride.fareBreakdown || {
    baseFarePaise: ride.farePaise,
    distanceFarePaise: 0,
    timeFarePaise: 0,
    taxPaise: 0,
    totalFarePaise: ride.farePaise,
  };

  const isCompleted = ride.status === 'COMPLETED';
  const displayRideId = ride.rideId || ride.id || ride.bookingId || '';

  return (
    <SafeAreaView style={styles.container}>
      <Header
        title={`Trip #${displayRideId.slice(-6).toUpperCase()}`}
        showBack
        rightElement={
          <Badge
            label={ride.status}
            variant={isCompleted ? 'success' : ride.status === 'CANCELLED' ? 'error' : 'info'}
          />
        }
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Pickup OTP Banner (for ongoing rides) */}
        {ride.pickupOtp && !isCompleted && ride.status !== 'CANCELLED' && (
          <View style={styles.otpBanner}>
            <View>
              <Text style={styles.otpText}>Share OTP with driver</Text>
              <Text style={styles.otpCode}>{ride.pickupOtp}</Text>
            </View>
            <TouchableOpacity onPress={handleResendOtp}>
              <Ionicons name="refresh" size={20} color="#92400E" />
            </TouchableOpacity>
          </View>
        )}

        {/* Route Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Route Information</Text>

          <View style={styles.routeRow}>
            <View style={styles.dotPickup} />
            <View style={{ flex: 1 }}>
              <Text style={styles.routeLabel}>Pickup Point</Text>
              <Text style={styles.routeAddress}>
                {ride.pickup?.address || (ride as any).pickupLabel || 'Pickup location'}
              </Text>
            </View>
          </View>

          <View style={styles.routeLine} />

          <View style={styles.routeRow}>
            <View style={styles.dotDropoff} />
            <View style={{ flex: 1 }}>
              <Text style={styles.routeLabel}>Dropoff Point</Text>
              <Text style={styles.routeAddress}>
                {ride.dropoff?.address || (ride as any).dropLabel || 'Dropoff location'}
              </Text>
            </View>
          </View>
        </View>

        {/* Driver Card */}
        {ride.driver && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Driver & Vehicle</Text>
            <View style={styles.driverRow}>
              <View style={styles.driverAvatar}>
                <Ionicons name="person" size={28} color={COLORS.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.driverName}>{ride.driver.name}</Text>
                {ride.driver.vehicle ? (
                  <Text style={styles.driverVehicle}>
                    {ride.driver.vehicle.color} {ride.driver.vehicle.make} {ride.driver.vehicle.model} • {ride.driver.vehicle.plateNumber}
                  </Text>
                ) : null}
              </View>
              {ride.driver.rating ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                  <Ionicons name="star" size={16} color="#F59E0B" />
                  <Text style={{ fontWeight: '700', fontSize: 14 }}>{ride.driver.rating.toFixed(1)}</Text>
                </View>
              ) : null}
            </View>
          </View>
        )}

        {/* Fare Breakdown Card (Tappable for full sheet) */}
        <TouchableOpacity
          style={styles.card}
          onPress={() => setFareModalVisible(true)}
          activeOpacity={0.8}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <Text style={styles.cardTitle}>Fare Breakdown</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={{ fontSize: 12, color: COLORS.primary, fontWeight: '600' }}>View Details</Text>
              <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
            </View>
          </View>

          <View style={styles.breakdownRow}>
            <Text style={styles.breakdownLabel}>Base Fare</Text>
            <Text style={styles.breakdownValue}>
              ₹{(breakdown.baseFarePaise / 100).toFixed(2)}
            </Text>
          </View>

          {breakdown.distanceFarePaise > 0 && (
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Distance Fare</Text>
              <Text style={styles.breakdownValue}>
                ₹{(breakdown.distanceFarePaise / 100).toFixed(2)}
              </Text>
            </View>
          )}

          {breakdown.timeFarePaise > 0 && (
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Time Fare</Text>
              <Text style={styles.breakdownValue}>
                ₹{(breakdown.timeFarePaise / 100).toFixed(2)}
              </Text>
            </View>
          )}

          {breakdown.taxPaise > 0 && (
            <View style={styles.breakdownRow}>
              <Text style={styles.breakdownLabel}>Taxes & GST</Text>
              <Text style={styles.breakdownValue}>
                ₹{(breakdown.taxPaise / 100).toFixed(2)}
              </Text>
            </View>
          )}

          {breakdown.couponDiscountPaise ? (
            <View style={styles.breakdownRow}>
              <Text style={[styles.breakdownLabel, { color: COLORS.success }]}>Promo Discount</Text>
              <Text style={[styles.breakdownValue, { color: COLORS.success }]}>
                - ₹{(breakdown.couponDiscountPaise / 100).toFixed(2)}
              </Text>
            </View>
          ) : null}

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Fare Paid</Text>
            <Text style={styles.totalValue}>
              {APP_CONFIG.currencySymbol}
              {(breakdown.totalFarePaise / 100).toFixed(2)}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Cash Confirmation Card (M16) */}
        {isCompleted && (ride.paymentMethod || '').toUpperCase().includes('CASH') && (
          <View style={[styles.card, { borderColor: customerCashConfirmed ? '#A7F3D0' : '#FDE68A', backgroundColor: customerCashConfirmed ? '#F0FDF4' : '#FFFDF5' }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Ionicons
                name={customerCashConfirmed ? 'checkmark-circle' : 'cash-outline'}
                size={28}
                color={customerCashConfirmed ? '#047857' : '#D97706'}
              />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: COLORS.text }}>
                  {customerCashConfirmed ? 'Cash Payment Acknowledged' : 'Cash Paid to Driver?'}
                </Text>
                <Text style={{ fontSize: 12, color: COLORS.textSecondary, marginTop: 2 }}>
                  {customerCashConfirmed
                    ? `Confirmed ${APP_CONFIG.currencySymbol}${((confirmedCashPaise ?? breakdown.totalFarePaise) / 100).toFixed(2)} paid to driver`
                    : `Please acknowledge handing over ${APP_CONFIG.currencySymbol}${(breakdown.totalFarePaise / 100).toFixed(2)} to driver`}
                </Text>
              </View>
              {!customerCashConfirmed && (
                <TouchableOpacity
                  onPress={() => setCashConfirmVisible(true)}
                  style={{
                    backgroundColor: '#047857',
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 8,
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>Confirm</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* Rating Summary (if already rated) */}
        {rating && (
          <View style={styles.card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={styles.cardTitle}>Your Review</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Ionicons
                    key={s}
                    name={s <= rating.stars ? 'star' : 'star-outline'}
                    size={18}
                    color={s <= rating.stars ? '#F59E0B' : COLORS.disabled}
                  />
                ))}
              </View>
            </View>

            {rating.tags && rating.tags.length > 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                {rating.tags.map((t) => (
                  <View
                    key={t}
                    style={{
                      backgroundColor: '#EFF6FF',
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: '#DBEAFE',
                    }}
                  >
                    <Text style={{ fontSize: 11, color: COLORS.primary, fontWeight: '600' }}>
                      {t.replace(/_/g, ' ')}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {rating.comment ? (
              <Text style={{ color: COLORS.text, fontSize: 13, fontStyle: 'italic', lineHeight: 18 }}>
                "{rating.comment}"
              </Text>
            ) : null}
          </View>
        )}

        {/* Actions */}
        <View style={styles.actionsRow}>
          {!isCompleted && ride.status !== 'CANCELLED' && (
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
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
          )}
          {isCompleted && (
            <>
              <AppButton
                title="View Official Receipt"
                variant="outline"
                onPress={() =>
                  router.push({
                    pathname: '/(app)/rides/receipt/[id]',
                    params: { id: ride.rideId || ride.id || ride.bookingId || '' },
                  })
                }
              />

              {!rating && (
                <AppButton
                  title="Rate This Ride"
                  onPress={() => setRatingModalVisible(true)}
                />
              )}
            </>
          )}

          <AppButton
            title="Need Help with this Ride?"
            variant="outline"
            onPress={() =>
              router.push({
                pathname: '/(app)/support',
                params: { rideId: ride.id },
              })
            }
          />
        </View>
      </ScrollView>

      <RatingModal
        visible={ratingModalVisible}
        onClose={() => setRatingModalVisible(false)}
        driverName={ride.driver?.name}
        vehicleInfo={
          ride.driver?.vehicle
            ? `${ride.driver.vehicle.color} ${ride.driver.vehicle.make} ${ride.driver.vehicle.model} • ${ride.driver.vehicle.plateNumber}`
            : undefined
        }
        driverRating={ride.driver?.rating}
        onSubmit={handleRateSubmit}
        isLoading={ratingSubmitting}
      />

      <FareBreakdownModal
        visible={fareModalVisible}
        onClose={() => setFareModalVisible(false)}
        breakdown={breakdown}
        paymentMethod={ride.paymentMethod || 'CASH'}
        paymentStatus={ride.paymentStatus || 'PAID'}
        rideId={ride.rideId || ride.id || ''}
        bookingId={ride.bookingId}
        driverName={ride.driver?.name}
        customerCashConfirmed={customerCashConfirmed}
        confirmedCashPaise={confirmedCashPaise}
        onOpenCashConfirm={() => {
          setFareModalVisible(false);
          setCashConfirmVisible(true);
        }}
        onPayOnline={() => {
          setFareModalVisible(false);
          setRazorpayModalVisible(true);
        }}
        onViewReceipt={() => {
          setFareModalVisible(false);
          router.push({
            pathname: '/(app)/rides/receipt/[id]',
            params: { id: ride.rideId || ride.id || ride.bookingId || '' },
          });
        }}
      />

      <RazorpayCheckoutModal
        visible={razorpayModalVisible}
        onClose={() => setRazorpayModalVisible(false)}
        amountPaise={breakdown?.totalFarePaise ?? 0}
        bookingId={ride?.bookingId}
        description={`Fare for Ride #${(ride?.rideId || ride?.id || '').slice(-6)}`}
        onSuccess={() => {
          setRazorpayModalVisible(false);
          loadRide();
        }}
      />

      <CashCollectionConfirmModal
        visible={cashConfirmVisible}
        onClose={() => setCashConfirmVisible(false)}
        rideId={ride.rideId || ride.id || ''}
        bookingId={ride.bookingId}
        farePaise={breakdown?.totalFarePaise ?? 0}
        driverName={ride.driver?.name}
        vehicleInfo={
          ride.driver?.vehicle
            ? `${ride.driver.vehicle.color} ${ride.driver.vehicle.make} ${ride.driver.vehicle.model}`
            : undefined
        }
        onConfirmed={(result) => {
          setCustomerCashConfirmed(true);
          setConfirmedCashPaise(result.confirmedPaise);
          loadRide();
        }}
      />
    </SafeAreaView>
  );
}
