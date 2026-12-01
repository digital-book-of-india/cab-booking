import { apiRequest } from './api';
import type {
  RatingView,
  RideDetails,
  RideHistoryItem,
  RideRatingInput,
  RideReceipt,
} from '../types/ride.types';
import type { DriverLocationUpdate } from '../types/rideState.types';

export interface BookingDetails {
  id: string;
  publicId?: string;
  status: string;
  rideId?: string;
  quoteId?: string;
  pickup: {
    label: string;
    lat: number;
    lng: number;
  };
  drop: {
    label: string;
    lat: number;
    lng: number;
  };
  categoryId: string;
  estimatedFarePaise: number;
  currency: string;
  assignedDriverId?: string;
  createdAt: string;
}

export interface BookingEvent {
  id: string;
  bookingId: string;
  type: string;
  status: string;
  createdAt: string;
  meta?: Record<string, unknown>;
}

export const RidesService = {
  /** Fetch the customer's ride history */
  async getHistory(): Promise<RideHistoryItem[]> {
    try {
      const res = await apiRequest<RideHistoryItem[] | { items: RideHistoryItem[] }>('customers/me/rides');
      if (Array.isArray(res)) return res;
      if (res && typeof res === 'object' && 'items' in res && Array.isArray(res.items)) return res.items;
      return [];
    } catch {
      return [];
    }
  },

  /** Get detailed information about a specific ride */
  async getRide(rideId: string): Promise<RideDetails> {
    return apiRequest<RideDetails>(`rides/${rideId}`);
  },

  /** Read current location and ETA for an active ride (REST fallback when socket is disconnected) */
  async getRideTracking(rideId: string): Promise<DriverLocationUpdate> {
    return apiRequest<DriverLocationUpdate>(`rides/${rideId}/track`);
  },

  /** Get an official receipt for a completed ride */
  async getReceipt(rideId: string): Promise<RideReceipt> {
    return apiRequest<RideReceipt>(`rides/${rideId}/receipt`);
  },

  /** Submit rating and feedback for a completed ride */
  async rateRide(rideId: string, input: RideRatingInput): Promise<RatingView> {
    return apiRequest<RatingView>(`rides/${rideId}/rating`, {
      method: 'POST',
      body: input,
    });
  },

  /** Fetch rating submitted for a ride */
  async getRideRating(rideId: string): Promise<RatingView | null> {
    try {
      return await apiRequest<RatingView>(`rides/${rideId}/rating`);
    } catch {
      return null;
    }
  },

  /** Get the pickup OTP for an ongoing ride */
  async getPickupOtp(rideId: string): Promise<{ otp: string }> {
    return apiRequest<{ otp: string }>(`rides/${rideId}/pickup-otp`);
  },

  /** Resend pickup OTP SMS to the customer */
  async resendPickupOtp(rideId: string): Promise<{ sent: boolean }> {
    return apiRequest<{ sent: boolean }>(`rides/${rideId}/otp/resend`, {
      method: 'POST',
    });
  },

  /** Fetch booking details by booking ID */
  async getBooking(bookingId: string): Promise<BookingDetails> {
    return apiRequest<BookingDetails>(`bookings/${bookingId}`);
  },

  /** Fetch timeline events for a booking */
  async getBookingEvents(bookingId: string): Promise<BookingEvent[]> {
    return apiRequest<BookingEvent[]>(`bookings/${bookingId}/events`);
  },

  /** Cancel an active booking with reason code */
  async cancelBooking(bookingId: string, reason: string): Promise<{ cancelled: boolean; cancellationFeePaise?: number }> {
    return apiRequest<{ cancelled: boolean; cancellationFeePaise?: number }>(`bookings/${bookingId}/cancel`, {
      method: 'POST',
      body: { reason },
    });
  },

  /** Retry dispatching for a booking if no driver was found */
  async retryDispatch(bookingId: string): Promise<{ retried: boolean; bookingId: string }> {
    return apiRequest<{ retried: boolean; bookingId: string }>(`bookings/${bookingId}/dispatch/retry`, {
      method: 'POST',
    });
  },
};
