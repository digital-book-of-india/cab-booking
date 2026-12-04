import { useCallback, useEffect, useState } from 'react';
import { BookingService } from '../services/booking.service';
import { RidesService } from '../services/rides.service';
import type { BookingDetail, BookingStatus } from '../types/booking.types';

const POLLABLE_STATUSES: readonly BookingStatus[] = [
  'REQUESTED',
  'DISPATCHING',
  'DRIVER_ASSIGNED',
  'DRIVER_ARRIVING',
  'DRIVER_ARRIVED',
];

const OTP_VISIBLE_STATUSES: readonly BookingStatus[] = [
  'DRIVER_ASSIGNED',
  'DRIVER_ARRIVING',
  'DRIVER_ARRIVED',
];

const POLL_INTERVAL_MS = 5000;

export function useBookingStatusPolling(
  initialBooking: BookingDetail | null,
  enabled: boolean,
) {
  const [polledState, setPolledState] = useState<{
    id: string;
    booking: BookingDetail;
  } | null>(null);
  const [otpState, setOtpState] = useState<{
    rideId: string;
    otp: string;
  } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const initialId = initialBooking?.bookingId ?? null;
  const booking =
    initialId && polledState?.id === initialId
      ? polledState.booking
      : initialBooking;

  const setBooking = useCallback((next: BookingDetail | null) => {
    if (!next) {
      setPolledState(null);
      return;
    }
    setPolledState({ id: next.bookingId, booking: next });
  }, []);

  const bookingId = booking?.bookingId ?? null;
  const status = booking?.status ?? null;
  const rideId = booking?.rideId ?? null;

  const refreshBooking = useCallback(async () => {
    if (!bookingId) return null;
    try {
      setRefreshing(true);
      const fresh = await BookingService.getBooking(bookingId);
      setPolledState({ id: fresh.bookingId, booking: fresh });
      return fresh;
    } catch {
      return null;
    } finally {
      setRefreshing(false);
    }
  }, [bookingId]);

  // Poll GET /bookings/:bookingId every 5s while waiting for/tracking pre-start dispatch
  useEffect(() => {
    if (!enabled || !bookingId || !status || !POLLABLE_STATUSES.includes(status)) {
      return;
    }

    const timer = setInterval(() => {
      BookingService.getBooking(bookingId)
        .then((fresh) => setPolledState({ id: fresh.bookingId, booking: fresh }))
        .catch(() => {
          // keep polling silently on transient network glitches
        });
    }, POLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [enabled, bookingId, status]);

  // Fetch real pickup OTP from GET /rides/:rideId/pickup-otp when a driver is assigned
  useEffect(() => {
    if (!enabled || !rideId || !status || !OTP_VISIBLE_STATUSES.includes(status)) {
      return;
    }

    let cancelled = false;
    RidesService.getPickupOtp(rideId)
      .then((res) => {
        if (!cancelled) {
          setOtpState({ rideId, otp: res.pickupOtp });
        }
      })
      .catch(() => {
        // leave null on failure
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, rideId, status]);

  const pickupOtp =
    enabled &&
    rideId &&
    status &&
    OTP_VISIBLE_STATUSES.includes(status) &&
    otpState?.rideId === rideId
      ? otpState.otp
      : null;

  return {
    booking,
    setBooking,
    pickupOtp,
    refreshing,
    refreshBooking,
  };
}
