import React from 'react';
import { Badge, type BadgeVariant } from '../common/Badge';
import type { BookingStatus } from '../../types/booking.types';

const STATUS_DISPLAY: Record<BookingStatus, { label: string; variant: BadgeVariant }> = {
  SCHEDULED: { label: 'Scheduled', variant: 'info' },
  REQUESTED: { label: 'Requested', variant: 'info' },
  DISPATCHING: { label: 'Finding Driver', variant: 'info' },
  DRIVER_ASSIGNED: { label: 'Driver Assigned', variant: 'info' },
  DRIVER_ARRIVING: { label: 'Arriving', variant: 'info' },
  DRIVER_ARRIVED: { label: 'Arrived', variant: 'warning' },
  IN_PROGRESS: { label: 'In Progress', variant: 'info' },
  COMPLETED: { label: 'Completed', variant: 'success' },
  CANCELLED: { label: 'Cancelled', variant: 'error' },
  NO_DRIVER_FOUND: { label: 'No Driver Found', variant: 'warning' },
  NO_SHOW: { label: 'No Show', variant: 'error' },
  INCIDENT_REVIEW: { label: 'Under Review', variant: 'warning' },
};

export function getBookingStatusMeta(status: string): {
  label: string;
  variant: BadgeVariant;
} {
  if (status in STATUS_DISPLAY) {
    return STATUS_DISPLAY[status as BookingStatus];
  }
  if (status === 'ACCEPTED' || status === 'ARRIVING' || status === 'ARRIVED') {
    return { label: 'Active', variant: 'info' };
  }
  return { label: status, variant: 'neutral' };
}

export type BookingStatusBadgeProps = {
  status: string;
};

export const BookingStatusBadge: React.FC<BookingStatusBadgeProps> = ({ status }) => {
  const meta = getBookingStatusMeta(status);
  return <Badge label={meta.label} variant={meta.variant} />;
};
