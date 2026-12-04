import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { APP_CONFIG } from '../../constants/config';
import type { BookingView } from '../../types/booking.types';
import type { RideHistoryItem } from '../../types/ride.types';
import { BookingStatusBadge } from '../bookings/BookingStatusBadge';
import { styles } from './RideCard.styles';

export type RideCardItem = BookingView | RideHistoryItem;

export type RideCardProps = {
  ride: RideCardItem;
  onPress: (ride: RideCardItem) => void;
};

function isBookingView(item: RideCardItem): item is BookingView {
  return 'tripKind' in item && typeof item.pickup === 'object' && item.pickup !== null && 'label' in item.pickup;
}

export const RideCard: React.FC<RideCardProps> = ({ ride, onPress }) => {
  const displayDateSource =
    isBookingView(ride) && ride.status === 'SCHEDULED' && ride.scheduledFor
      ? ride.scheduledFor
      : ride.createdAt;
  const formattedDate = new Date(displayDateSource).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
  const fareVal = ride.finalFarePaise ?? ride.estimatedFarePaise ?? (isBookingView(ride) ? 0 : ride.farePaise ?? 0);
  const fareRupees = (fareVal / 100).toFixed(2);
  const tripId = ride.bookingId || ride.rideId || (!isBookingView(ride) ? ride.id : '') || '';

  const pickupText = isBookingView(ride)
    ? ride.pickup.label || 'Pickup location'
    : ride.pickup?.address || ride.pickupLabel || 'Pickup location';
  const dropText = isBookingView(ride)
    ? ride.drop.label || (ride.tripKind === 'RENTAL' ? 'Hourly Rental' : 'Dropoff location')
    : ride.dropoff?.address || ride.dropLabel || 'Dropoff location';

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onPress(ride)}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <Text style={styles.date}>
          {isBookingView(ride) && ride.status === 'SCHEDULED'
            ? `Scheduled • ${formattedDate}`
            : formattedDate}
        </Text>
        <BookingStatusBadge status={ride.status} />
      </View>

      <View style={styles.routeContainer}>
        <View style={styles.pointRow}>
          <View style={styles.dotPickup} />
          <Text style={styles.addressText} numberOfLines={1}>
            {pickupText}
          </Text>
        </View>

        <View style={styles.routeLine} />

        <View style={styles.pointRow}>
          <View style={styles.dotDropoff} />
          <Text style={styles.addressText} numberOfLines={1}>
            {dropText}
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <View style={styles.driverInfo}>
          {!isBookingView(ride) && ride.driver ? (
            <>
              <Ionicons name="person-circle" size={18} color={COLORS.textSecondary} />
              <Text style={styles.driverName}>{ride.driver.name}</Text>
            </>
          ) : (
            <Text style={styles.driverName}>
              Booking #{tripId.slice(-6).toUpperCase()}
            </Text>
          )}
        </View>
        <Text style={styles.fareText}>
          {APP_CONFIG.currencySymbol}
          {fareRupees}
        </Text>
      </View>
    </TouchableOpacity>
  );
};
