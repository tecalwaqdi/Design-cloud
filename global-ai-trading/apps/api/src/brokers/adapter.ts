import type { OrderSide, OrderType, TimeInForce, TradingEnv } from '@prisma/client';

/** One contract for every broker (section 06). Strategies and risk rules never see a concrete broker. */
export interface Capabilities {
  read: boolean; trade: boolean; cancel: boolean; nativeReplace: boolean; streaming: boolean;
  orderTypes: OrderType[]; tifs: TimeInForce[]; instrumentTypes: string[]; mics: string[] | '*';
  brokerHeldProtection: boolean; fractional: boolean; notes: string[];
}
export const NO_CAPS: Capabilities = { read: false, trade: false, cancel: false, nativeReplace: false, streaming: false, orderTypes: [], tifs: [], instrumentTypes: [], mics: [], brokerHeldProtection: false, fractional: false, notes: [] };

export interface BrokerAccount { externalId: string; name: string; currency: string; env: TradingEnv; tradingBlocked: boolean }
export interface BrokerBalance { currency: string; total: string; settled: string }
export interface BrokerPosition { symbol: string; externalInstrumentId: string; mic?: string; currency: string; qty: string; avgCost?: string }
export type BrokerOrderStatus = 'ACCEPTED' | 'PARTIALLY_FILLED' | 'FILLED' | 'CANCELED' | 'REJECTED' | 'EXPIRED';
export interface BrokerOrder { brokerOrderId: string; clientOrderId: string; status: BrokerOrderStatus; filledQty: string; reason?: string }
export interface BrokerExecution { execId: string; brokerOrderId: string; clientOrderId?: string; qty: string; price: string; commission: string; at: Date }
export interface PlaceRequest { clientOrderId: string; symbol: string; externalInstrumentId: string; mic: string; currency: string; instrumentType: string; side: OrderSide; type: OrderType; tif: TimeInForce; qty: string; limitPrice?: string; stopPrice?: string }
export interface InstrumentHit { symbol: string; name: string; mic: string | null; exchange: string; currency: string; type: string; externalId: string; tradable: boolean }

/** The broker answered and refused. Nothing is working at the broker. */
export class BrokerRejected extends Error { constructor(m: string, public code = 'REJECTED') { super(m); } }
/** Credentials were refused, so the request had no effect. */
export class BrokerAuthError extends Error {}
/** No definitive answer. The order may or may not exist. Never retried automatically. */
export class BrokerUncertain extends Error {}

export interface BrokerAdapter {
  readonly key: string;
  capabilities(): Promise<Capabilities>;
  test(): Promise<{ ok: boolean; detail: string; latencyMs: number }>;
  accounts(): Promise<BrokerAccount[]>;
  balances(ext: string): Promise<BrokerBalance[]>;
  positions(ext: string): Promise<BrokerPosition[]>;
  openOrders(ext: string): Promise<BrokerOrder[]>;
  /** Returns null only when the broker positively states that no such order exists. */
  orderByClientId(ext: string, clientOrderId: string): Promise<BrokerOrder | null>;
  executions(ext: string, since: Date): Promise<BrokerExecution[]>;
  place(ext: string, r: PlaceRequest): Promise<BrokerOrder>;
  cancel(ext: string, brokerOrderId: string): Promise<void>;
  search(q: string): Promise<InstrumentHit[]>;
  /** The broker accepts a cancel only from the connection that placed the order. */
  readonly cancelOnlyFromSender?: boolean;
  close?(): void;
}
