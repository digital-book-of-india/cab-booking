import { apiRequest } from './api';
import { BookingService } from './booking.service';
import type {
  CancelBookingInput,
  CancelBookingResult,
  CancelPreview,
} from '../types/booking.types';
import type {
  RatingView,
  RideDetails,
  RideHistoryItem,
  RideRatingInput,
  RideReceipt,
} from '../types/ride.types';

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
  async getPickupOtp(
    rideId: string,
  ): Promise<{ pickupOtp: string; expiresAt: string; attemptsRemaining: number }> {
    return apiRequest<{ pickupOtp: string; expiresAt: string; attemptsRemaining: number }>(
      `rides/${rideId}/pickup-otp`,
    );
  },

  /** Resend pickup OTP SMS to the customer */
  async resendPickupOtp(
    rideId: string,
  ): Promise<{ pickupOtp?: string; expiresAt?: string; sent?: boolean }> {
    return apiRequest<{ pickupOtp?: string; expiresAt?: string; sent?: boolean }>(
      `rides/${rideId}/otp/resend`,
      {
        method: 'POST',
      },
    );
  },

  /** Get preview of cancellation fee/policy before cancelling */
  async getCancelPreview(bookingId: string): Promise<CancelPreview> {
    return BookingService.getCancelPreview(bookingId);
  },

  /** Cancel a booking / ride */
  async cancelBooking(
    bookingId: string,
    input: CancelBookingInput,
  ): Promise<CancelBookingResult> {
    return BookingService.cancelBooking(bookingId, input);
  },
};
