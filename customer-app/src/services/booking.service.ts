import { ApiError, apiRequest, apiRequestWithMeta } from './api';
import type { PaginationMeta } from '../types/api.types';
import type {
  BookingDetail,
  BookingEvent,
  BookingListParams,
  BookingStatus,
  BookingView,
  CancelBookingInput,
  CancelBookingResult,
  CancelPreview,
  CreateBookingInput,
} from '../types/booking.types';

export const CANCELLABLE_BOOKING_STATUSES: readonly BookingStatus[] = [
  'SCHEDULED',
  'REQUESTED',
  'DISPATCHING',
  'DRIVER_ASSIGNED',
  'DRIVER_ARRIVING',
  'DRIVER_ARRIVED',
];

export const ACTIVE_BOOKING_STATUSES: readonly BookingStatus[] = [
  'REQUESTED',
  'DISPATCHING',
  'DRIVER_ASSIGNED',
  'DRIVER_ARRIVING',
  'DRIVER_ARRIVED',
  'IN_PROGRESS',
];

export const CUSTOMER_CANCEL_REASONS: readonly {
  code: CancelBookingInput['reasonCode'];
  label: string;
}[] = [
  { code: 'CHANGED_MIND', label: 'Changed my mind' },
  { code: 'BOOKED_BY_MISTAKE', label: 'Booked by mistake' },
  { code: 'WAIT_TOO_LONG', label: 'Wait time is too long' },
  { code: 'DRIVER_ASKED_TO_CANCEL', label: 'Driver asked to cancel' },
  { code: 'OTHER', label: 'Other reason' },
];

export type ParsedBookingError = {
  message: string;
  code?: string;
  field?: string;
  isUnpaidBalance: boolean;
  isRestricted: boolean;
  isQuoteProblem: boolean;
  isNotServiceable: boolean;
  isInvalidState: boolean;
  isRateLimited: boolean;
};

export const BookingService = {
  /** Generate an Idempotency-Key conforming to backend ^[A-Za-z0-9_.:-]+$ (8-128 chars). */
  generateIdempotencyKey(): string {
    const rand = Math.random().toString(36).slice(2, 10);
    return `bk_${Date.now()}_${rand}`;
  },

  canCancelStatus(status: BookingStatus): boolean {
    return CANCELLABLE_BOOKING_STATUSES.includes(status);
  },

  isBookingId(id: string): boolean {
    return /^bk_[0-9a-f]{12}$/.test(id);
  },

  /** Create a booking from an active fare quote with Idempotency-Key. */
  async createBooking(
    input: CreateBookingInput,
    idempotencyKey: string,
    signal?: AbortSignal,
  ): Promise<BookingView> {
    return apiRequest<BookingView>('bookings', {
      method: 'POST',
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
      body: input,
      ...(signal ? { signal } : {}),
    });
  },

  /** List the customer's bookings (scheduled sorted soonest-first; others newest-first). */
  async listBookings(
    params: BookingListParams = {},
    signal?: AbortSignal,
  ): Promise<{ items: BookingView[]; meta: PaginationMeta }> {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    if (params.status) query.set('status', params.status);
    const qs = query.toString();
    const res = await apiRequestWithMeta<BookingView[], PaginationMeta>(
      `bookings${qs ? `?${qs}` : ''}`,
      signal ? { signal } : {},
    );
    return {
      items: Array.isArray(res.data) ? res.data : [],
      meta: res.meta ?? {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        total: Array.isArray(res.data) ? res.data.length : 0,
        totalPages: 1,
      },
    };
  },

  /** Fetch full booking details including assigned driver card (when assigned). */
  async getBooking(bookingId: string, signal?: AbortSignal): Promise<BookingDetail> {
    return apiRequest<BookingDetail>(`bookings/${encodeURIComponent(bookingId)}`, {
      ...(signal ? { signal } : {}),
    });
  },

  /** Fetch chronological booking status timeline events. */
  async getBookingEvents(
    bookingId: string,
    signal?: AbortSignal,
  ): Promise<BookingEvent[]> {
    return apiRequest<BookingEvent[]>(
      `bookings/${encodeURIComponent(bookingId)}/events`,
      signal ? { signal } : {},
    );
  },

  /** Move a waiting SCHEDULED booking to a new pickup time. */
  async rescheduleBooking(
    bookingId: string,
    scheduledForIso: string,
  ): Promise<BookingView> {
    return apiRequest<BookingView>(
      `bookings/${encodeURIComponent(bookingId)}/schedule`,
      {
        method: 'PATCH',
        body: { scheduledFor: scheduledForIso },
      },
    );
  },

  /** Preview cancellation eligibility and fee before confirming cancel. */
  async getCancelPreview(bookingId: string): Promise<CancelPreview> {
    return apiRequest<CancelPreview>(
      `bookings/${encodeURIComponent(bookingId)}/cancel-preview`,
    );
  },

  /** Cancel a booking with a backend-validated reason code and optional note. */
  async cancelBooking(
    bookingId: string,
    input: CancelBookingInput,
  ): Promise<CancelBookingResult> {
    return apiRequest<CancelBookingResult>(
      `bookings/${encodeURIComponent(bookingId)}/cancel`,
      {
        method: 'POST',
        body: {
          reasonCode: input.reasonCode,
          ...(input.note?.trim() ? { note: input.note.trim() } : {}),
        },
      },
    );
  },

  /** Map backend error codes without relying on brittle error message matching. */
  parseError(
    err: unknown,
    fallback = 'Could not process booking request. Please try again.',
  ): ParsedBookingError {
    if (err instanceof ApiError) {
      const firstField = err.fieldErrors[0];
      const field = firstField?.field;
      const isUnpaidBalance = err.code === 'UNPAID_BALANCE' || err.status === 402;
      const isRestricted = err.code === 'BOOKING_RESTRICTED';
      const isQuoteProblem =
        err.code === 'QUOTE_EXPIRED' ||
        err.code === 'QUOTE_ALREADY_USED' ||
        err.code === 'QUOTE_MISMATCH';
      const isNotServiceable = err.code === 'NOT_SERVICEABLE';
      const isInvalidState = err.code === 'RIDE_INVALID_STATE';
      const isRateLimited = err.code === 'RATE_LIMITED' || err.status === 429;

      const message = firstField?.message || err.message || fallback;

      return {
        message,
        code: err.code,
        field,
        isUnpaidBalance,
        isRestricted,
        isQuoteProblem,
        isNotServiceable,
        isInvalidState,
        isRateLimited,
      };
    }

    return {
      message: err instanceof Error ? err.message : fallback,
      isUnpaidBalance: false,
      isRestricted: false,
      isQuoteProblem: false,
      isNotServiceable: false,
      isInvalidState: false,
      isRateLimited: false,
    };
  },
};
