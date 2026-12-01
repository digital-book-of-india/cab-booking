/**
 * Ride and Booking State Machine types matching the backend specification
 * (PDF Section 4: Ride, Booking & Payment State Machines)
 */

export type BookingStatus =
  | 'REQUESTED'
  | 'DISPATCHING'
  | 'DRIVER_ASSIGNED'
  | 'CANCELLED'
  | 'NO_DRIVER_FOUND';

export type RideStatus =
  | 'DRIVER_ASSIGNED'
  | 'DRIVER_ARRIVING'
  | 'DRIVER_ARRIVED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

export type CombinedRideLifecycleState =
  | 'REQUESTED'
  | 'DISPATCHING'
  | 'DRIVER_ASSIGNED'
  | 'DRIVER_ARRIVING'
  | 'DRIVER_ARRIVED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_DRIVER_FOUND'
  | 'NO_SHOW';

export interface DriverPublicProfile {
  id: string;
  name: string;
  phone: string;
  rating: number;
  totalTrips?: number;
  avatarUrl?: string;
}

export interface VehiclePublicProfile {
  id: string;
  category: string;
  make: string;
  model: string;
  color?: string;
  registrationNumber: string;
}

export interface DriverLocationUpdate {
  rideId: string;
  driver: {
    lat: number;
    lng: number;
    headingDegrees?: number;
    accuracyMeters?: number;
    speedMetersPerSecond?: number;
  };
  etaSeconds: number;
  recordedAt: string;
}

export interface BookingStatusEvent {
  bookingId: string;
  status: BookingStatus;
  rideId?: string;
  assignedDriverId?: string;
  timestamp: string;
  reason?: string;
}

export interface RideStatusEvent {
  rideId: string;
  bookingId?: string;
  status: RideStatus;
  eventTimestamp: string;
}

export interface RideDriverAssignedEvent {
  bookingId: string;
  rideId: string;
  status: 'DRIVER_ASSIGNED';
  pickupEtaSeconds: number;
  driver: DriverPublicProfile;
  vehicle: VehiclePublicProfile;
  pickupOtp?: string;
}

export type ServerEventName =
  | 'hello'
  | 'booking:status'
  | 'ride:status'
  | 'ride:update'
  | 'driver:location'
  | 'auth:expired'
  | 'auth:revoked';

export interface Envelope<T = unknown> {
  id: string;
  type: ServerEventName | string;
  at: string;
  data: T;
}

export interface SosIncidentPayload {
  type: 'SAFETY_EMERGENCY';
  location: {
    lat: number;
    lng: number;
  };
  message?: string;
}

export interface CancelBookingPayload {
  reason: string;
}
