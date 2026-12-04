import type { OutstationQuoteSnapshot, QuotePointView, QuoteTripKind, RentalQuoteSnapshot } from './quotes.types';

export type BookingStatus =
  | 'SCHEDULED'
  | 'REQUESTED'
  | 'DISPATCHING'
  | 'DRIVER_ASSIGNED'
  | 'DRIVER_ARRIVING'
  | 'DRIVER_ARRIVED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_DRIVER_FOUND'
  | 'NO_SHOW'
  | 'INCIDENT_REVIEW';

export type PaymentStatus =
  | 'NOT_DUE'
  | 'DUE'
  | 'PROCESSING'
  | 'PAID'
  | 'FAILED'
  | 'PARTIALLY_PAID'
  | 'DISPUTED'
  | 'REFUND_PENDING'
  | 'REFUNDED'
  | 'WRITTEN_OFF'
  | 'BILLED';

export type BookingPaymentMethod = 'CASH' | 'ONLINE' | 'CORPORATE';

export type BookingRideType = 'INSTANT' | 'SCHEDULED';

export type CustomerCancelReasonCode =
  | 'CHANGED_MIND'
  | 'BOOKED_BY_MISTAKE'
  | 'WAIT_TOO_LONG'
  | 'DRIVER_ASKED_TO_CANCEL'
  | 'OTHER';

export type BookingPickupInput = {
  lat: number;
  lng: number;
  label?: string;
  contactName?: string;
  contactPhone?: string;
};

export type BookingPointInput = {
  lat: number;
  lng: number;
  label?: string;
};

export type CreateBookingInput = {
  quoteId: string;
  paymentMethod: BookingPaymentMethod;
  corporateReference?: string;
  rideType: BookingRideType;
  scheduledFor?: string;
  notes?: string;
  pickup?: BookingPickupInput;
  drop?: BookingPointInput;
  categoryId?: string;
  tripKind?: QuoteTripKind;
  stops?: BookingPointInput[];
};

export type BookingPickupView = QuotePointView & {
  contactName: string | null;
  contactPhone: string | null;
};

export type BookingFeeView = {
  type: 'CANCELLATION' | 'NO_SHOW';
  amountPaise: number;
  status: 'DUE' | 'WAIVED';
};

export type BookingCancellationView = {
  actor: 'CUSTOMER' | 'DRIVER' | 'SYSTEM' | 'ADMIN';
  reasonCode: string | null;
  at: string | null;
};

export type BookingCouponView = {
  code: string;
  estimatedDiscountPaise: number;
};

export type BookingDriverCard = {
  rating: { average: number; count: number } | null;
  firstName: string | null;
  vehicle: {
    make: string | null;
    model: string | null;
    color: string | null;
    registrationNumber: string;
    categoryId: string;
  } | null;
};

export type BookingView = {
  bookingId: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: BookingPaymentMethod;
  rideType: BookingRideType;
  scheduledFor: string | null;
  billedToCompany: boolean;
  corporateReference: string | null;
  quoteId: string;
  categoryId: string;
  estimatedFarePaise: number;
  currency: string;
  pickup: BookingPickupView;
  drop: QuotePointView;
  stops: QuotePointView[];
  tripKind: QuoteTripKind;
  rental: RentalQuoteSnapshot | null;
  outstation: OutstationQuoteSnapshot | null;
  fare: unknown;
  notes: string | null;
  createdAt: string;
  rideId: string | null;
  finalFarePaise: number | null;
  completedAt: string | null;
  fee: BookingFeeView | null;
  receiptNumber: string | null;
  coupon: BookingCouponView | null;
  grossFarePaise: number | null;
  discountPaise: number | null;
  amountDuePaise: number;
  cancellation: BookingCancellationView | null;
};

export type BookingDetail = BookingView & {
  driver: BookingDriverCard | null;
};

export type BookingEvent = {
  type: string;
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus | null;
  actorType: 'CUSTOMER' | 'DRIVER' | 'ADMIN' | 'SYSTEM';
  at: string;
};

export type BookingListParams = {
  status?: BookingStatus;
  page?: number;
  limit?: number;
};

export type CancelPreviewReason =
  | 'FREE_BEFORE_ASSIGNMENT'
  | 'DRIVER_NOT_MOVING'
  | 'WITHIN_FREE_WINDOW'
  | 'AFTER_FREE_WINDOW';

export type CancelPreview = {
  bookingId: string;
  canCancel: boolean;
  feePaise: number;
  currency: string;
  reason: CancelPreviewReason;
  freeUntil: string | null;
};

export type CancelBookingInput = {
  reasonCode: CustomerCancelReasonCode;
  note?: string;
};

export type CancelBookingResult = {
  bookingId: string;
  status: 'CANCELLED';
  fee: BookingFeeView | null;
};
