import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../common/AppButton';
import { COLORS } from '../../constants/colors';
import { BookingService } from '../../services/booking.service';
import { QuotesService } from '../../services/quotes.service';
import { styles } from '../../styles/home/BookingConfirmView.styles';
import type { BookingDetail } from '../../types/booking.types';
import { BookingStatusBadge } from '../bookings/BookingStatusBadge';

export type BookingConfirmViewProps = {
  step: 'CONFIRMING' | 'CONFIRMED';
  booking: BookingDetail | null;
  pickupOtp: string | null;
  onViewDetails: () => void;
  onCancelBooking: () => void;
  onRetryBooking: () => void;
};

export const BookingConfirmView: React.FC<BookingConfirmViewProps> = ({
  step,
  booking,
  pickupOtp,
  onViewDetails,
  onCancelBooking,
  onRetryBooking,
}) => {
  if (step === 'CONFIRMING' || !booking) {
    return (
      <View style={styles.confirmingBox}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.confirmingTitle}>Creating your booking...</Text>
        <Text style={styles.confirmingSub}>Locking fare quote & starting dispatch</Text>
      </View>
    );
  }

  const isSearching =
    booking.status === 'REQUESTED' || booking.status === 'DISPATCHING';
  const isScheduled = booking.status === 'SCHEDULED';
  const isNoDriver = booking.status === 'NO_DRIVER_FOUND';
  const isCancelled = booking.status === 'CANCELLED';
  const canCancel = BookingService.canCancelStatus(booking.status);

  const driver = booking.driver;
  const driverTitle = driver
    ? `${driver.firstName || 'Driver'}${
        driver.rating ? ` • ${driver.rating.average.toFixed(1)} ★` : ''
      }`
    : null;
  const vehicleLabel = driver?.vehicle
    ? [
        driver.vehicle.color,
        driver.vehicle.make,
        driver.vehicle.model,
        driver.vehicle.registrationNumber,
      ]
        .filter(Boolean)
        .join(' • ')
    : null;

  let heading = 'Booking Confirmed';
  let subtext = `Booking #${booking.bookingId.slice(-6).toUpperCase()}`;

  if (isScheduled && booking.scheduledFor) {
    heading = 'Ride Scheduled!';
    subtext = `Pickup scheduled for ${new Date(booking.scheduledFor).toLocaleString(
      'en-IN',
      {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      },
    )}`;
  } else if (isSearching) {
    heading = 'Finding Your Driver...';
    subtext = 'Checking nearby eligible drivers in your zone';
  } else if (booking.status === 'DRIVER_ASSIGNED') {
    heading = 'Driver Assigned!';
    subtext = 'Your driver is preparing to head to pickup';
  } else if (booking.status === 'DRIVER_ARRIVING') {
    heading = 'Driver Is On The Way!';
    subtext = 'Heading to your pickup location';
  } else if (booking.status === 'DRIVER_ARRIVED') {
    heading = 'Driver Has Arrived!';
    subtext = 'Share your pickup OTP with the driver';
  } else if (booking.status === 'IN_PROGRESS') {
    heading = 'Ride In Progress';
    subtext = 'Enjoy your trip';
  } else if (isNoDriver) {
    heading = 'No Drivers Available';
    subtext = 'We could not find a driver nearby right now.';
  } else if (isCancelled) {
    heading = 'Booking Cancelled';
    subtext = booking.cancellation?.reasonCode
      ? `Cancelled (${booking.cancellation.reasonCode.replaceAll('_', ' ')})`
      : 'This booking was cancelled.';
  }

  return (
    <View style={styles.confirmContainer}>
      {isSearching ? (
        <View style={styles.searchingIconBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : isNoDriver || isCancelled ? (
        <View style={styles.warnIconBox}>
          <Ionicons
            name={isNoDriver ? 'car-outline' : 'close-circle'}
            size={44}
            color={isNoDriver ? COLORS.warning : COLORS.error}
          />
        </View>
      ) : (
        <View style={styles.confirmIconBox}>
          <Ionicons
            name={isScheduled ? 'calendar' : 'checkmark-circle'}
            size={44}
            color={COLORS.success}
          />
        </View>
      )}

      <Text style={styles.confirmTitle}>{heading}</Text>
      <Text style={styles.confirmSub}>{subtext}</Text>

      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Status</Text>
          <BookingStatusBadge status={booking.status} />
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Estimated Fare</Text>
          <Text style={styles.summaryValue}>
            {QuotesService.formatPaise(
              booking.estimatedFarePaise,
              booking.currency,
            )}
          </Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Payment</Text>
          <Text style={styles.summaryValue}>{booking.paymentMethod}</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Pickup</Text>
          <Text style={styles.summaryValue} numberOfLines={1}>
            {booking.pickup.label || 'Pickup location'}
          </Text>
        </View>
      </View>

      {driver ? (
        <View style={styles.driverInfoCard}>
          <View style={styles.driverLeft}>
            <View style={styles.driverAvatar}>
              <Ionicons name="person" size={24} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.driverName}>{driverTitle}</Text>
              {vehicleLabel ? (
                <Text style={styles.driverCar} numberOfLines={1}>
                  {vehicleLabel}
                </Text>
              ) : null}
            </View>
          </View>

          {pickupOtp ? (
            <View style={styles.otpBadge}>
              <Text style={styles.otpLabel}>START OTP</Text>
              <Text style={styles.otpCode}>{pickupOtp}</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.actionsStack}>
        {isNoDriver ? (
          <AppButton title="Try Booking Again" onPress={onRetryBooking} />
        ) : (
          <AppButton title="View Booking Details" onPress={onViewDetails} />
        )}
        {canCancel ? (
          <AppButton
            title={isSearching ? 'Cancel Search' : 'Cancel Booking'}
            variant="outline"
            onPress={onCancelBooking}
          />
        ) : null}
      </View>
    </View>
  );
};
