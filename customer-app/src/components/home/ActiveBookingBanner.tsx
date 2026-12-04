import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../constants/colors';
import { styles } from '../../styles/home/ActiveBookingBanner.styles';
import type { BookingView } from '../../types/booking.types';
import { BookingStatusBadge } from '../bookings/BookingStatusBadge';

export type ActiveBookingBannerProps = {
  booking: BookingView;
  onPress: (bookingId: string) => void;
};

export const ActiveBookingBanner: React.FC<ActiveBookingBannerProps> = ({
  booking,
  onPress,
}) => {
  const isScheduled = booking.status === 'SCHEDULED';
  const title = isScheduled && booking.scheduledFor
    ? `Scheduled • ${new Date(booking.scheduledFor).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })}`
    : 'Ongoing Booking';

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onPress(booking.bookingId)}
      activeOpacity={0.8}
    >
      <View style={styles.iconBox}>
        <Ionicons
          name={isScheduled ? 'calendar' : 'car'}
          size={20}
          color={COLORS.white}
        />
      </View>

      <View style={styles.info}>
        <View style={styles.topRow}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <BookingStatusBadge status={booking.status} />
        </View>
        <Text style={styles.routeText} numberOfLines={1}>
          {booking.pickup.label || 'Pickup'} → {booking.drop.label || booking.tripKind}
        </Text>
      </View>

      <Ionicons name="chevron-forward" size={18} color={COLORS.primaryDark} />
    </TouchableOpacity>
  );
};
