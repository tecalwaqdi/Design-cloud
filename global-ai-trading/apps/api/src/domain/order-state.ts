import type { OrderStatus } from '@prisma/client';
const T: Record<OrderStatus, OrderStatus[]> = {
  DRAFT: ['PENDING_APPROVAL', 'QUEUED', 'BLOCKED', 'CANCELED'],
  PENDING_APPROVAL: ['QUEUED', 'BLOCKED', 'CANCELED', 'EXPIRED'],
  QUEUED: ['SENDING', 'BLOCKED', 'CANCELED', 'EXPIRED'],
  SENDING: ['ACCEPTED', 'PARTIALLY_FILLED', 'FILLED', 'REJECTED', 'UNKNOWN', 'CANCELED', 'EXPIRED'],
  // UNKNOWN never returns to QUEUED or SENDING: an uncertain order is never sent twice.
  UNKNOWN: ['ACCEPTED', 'PARTIALLY_FILLED', 'FILLED', 'REJECTED', 'CANCELED', 'EXPIRED'],
  ACCEPTED: ['PARTIALLY_FILLED', 'FILLED', 'CANCEL_REQUESTED', 'CANCELED', 'REJECTED', 'EXPIRED'],
  PARTIALLY_FILLED: ['FILLED', 'CANCEL_REQUESTED', 'CANCELED', 'EXPIRED'],
  CANCEL_REQUESTED: ['CANCELED', 'FILLED', 'PARTIALLY_FILLED', 'ACCEPTED', 'EXPIRED', 'REJECTED'],
  FILLED: [], CANCELED: [], REJECTED: [], EXPIRED: [], BLOCKED: [],
};
export const canTransition = (a: OrderStatus, b: OrderStatus) => T[a].includes(b);
export const TERMINAL: OrderStatus[] = ['FILLED', 'CANCELED', 'REJECTED', 'EXPIRED', 'BLOCKED'];
export const AT_BROKER: OrderStatus[] = ['SENDING', 'ACCEPTED', 'PARTIALLY_FILLED', 'CANCEL_REQUESTED', 'UNKNOWN'];
export const NOT_SENT: OrderStatus[] = ['DRAFT', 'PENDING_APPROVAL', 'QUEUED'];
export const OPEN: OrderStatus[] = ['PENDING_APPROVAL', 'QUEUED', ...AT_BROKER];
