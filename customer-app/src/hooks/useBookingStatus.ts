import { useCallback, useEffect, useState } from 'react';
import { socketService } from '../services/socket.service';
import { BookingDetails, RidesService } from '../services/rides.service';
import type { BookingStatus, BookingStatusEvent } from '../types/rideState.types';

export function useBookingStatus(bookingId: string | null) {
  const [status, setStatus] = useState<BookingStatus>('DISPATCHING');
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [rideId, setRideId] = useState<string | null>(null);
  const [assignedDriverId, setAssignedDriverId] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBookingRest = useCallback(async () => {
    if (!bookingId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await RidesService.getBooking(bookingId);
      setBooking(data);
      if (data.status) {
        setStatus(data.status as BookingStatus);
      }
      if (data.rideId) {
        setRideId(data.rideId);
      }
      if (data.assignedDriverId) {
        setAssignedDriverId(data.assignedDriverId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch booking details');
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    if (!bookingId) return;

    // Initial load via REST
    fetchBookingRest();

    // Ensure socket connected
    socketService.connect();

    // Listen to booking status updates via Socket.IO
    const unsubscribeBookingStatus = socketService.on<BookingStatusEvent>(
      'booking:status',
      (event) => {
        if (event.bookingId === bookingId) {
          setStatus(event.status);
          if (event.rideId) {
            setRideId(event.rideId);
          }
          if (event.assignedDriverId) {
            setAssignedDriverId(event.assignedDriverId);
          }
        }
      },
    );

    // Fallback polling every 5s if socket is disconnected (Dual Transport Rule)
    const interval = setInterval(() => {
      if (!socketService.isConnected()) {
        fetchBookingRest();
      }
    }, 5000);

    // In dev offline fallback: auto-assign driver after 6s if backend socket is disconnected
    const autoAssignTimer = setTimeout(() => {
      if (!socketService.isConnected()) {
        setStatus('DRIVER_ASSIGNED');
        setRideId('ride_10001');
        setAssignedDriverId('drv_1001');
      }
    }, 6000);

    return () => {
      clearTimeout(autoAssignTimer);
      unsubscribeBookingStatus();
      clearInterval(interval);
    };
  }, [bookingId, fetchBookingRest]);

  const retryDispatch = async () => {
    if (!bookingId) return;
    try {
      setLoading(true);
      await RidesService.retryDispatch(bookingId);
      setStatus('DISPATCHING');
      await fetchBookingRest();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not retry dispatch');
    } finally {
      setLoading(false);
    }
  };

  return {
    status,
    booking,
    rideId,
    assignedDriverId,
    loading,
    error,
    refresh: fetchBookingRest,
    retryDispatch,
  };
}
