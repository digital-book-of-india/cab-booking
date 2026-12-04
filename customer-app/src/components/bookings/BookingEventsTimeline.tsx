import React from 'react';
import { Text, View } from 'react-native';
import { styles } from '../../styles/bookings/BookingEventsTimeline.styles';
import type { BookingEvent } from '../../types/booking.types';

export type BookingEventsTimelineProps = {
  events: BookingEvent[];
};

function formatEventLabel(event: BookingEvent): string {
  if (event.toStatus) {
    return `${event.type.replaceAll('_', ' ')} → ${event.toStatus.replaceAll('_', ' ')}`;
  }
  return event.type.replaceAll('_', ' ');
}

export const BookingEventsTimeline: React.FC<BookingEventsTimelineProps> = ({
  events,
}) => {
  if (events.length === 0) return null;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Booking Timeline</Text>
      {events.map((event, index) => {
        const isLast = index === events.length - 1;
        const timeText = new Date(event.at).toLocaleString('en-IN', {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        });

        return (
          <View key={`${event.type}-${event.at}-${index}`} style={styles.row}>
            <View style={styles.rail}>
              <View style={styles.dot} />
              {!isLast ? <View style={styles.line} /> : null}
            </View>
            <View style={styles.content}>
              <Text style={styles.eventTitle}>{formatEventLabel(event)}</Text>
              <Text style={styles.eventMeta}>
                {timeText} • {event.actorType}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
};
