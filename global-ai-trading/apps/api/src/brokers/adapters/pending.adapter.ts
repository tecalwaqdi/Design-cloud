import { BrokerAdapter, BrokerRejected, NO_CAPS } from '../adapter.js';
/**
 * For brokers without a published or granted interface (Derayah, Derayah Global) and for manual accounts.
 * It satisfies the contract by refusing, and says why. It never pretends that a connection works.
 */
export class PendingAdapter implements BrokerAdapter {
  constructor(readonly key: string, private reason: string) {}
  private no = async (): Promise<never> => { throw new BrokerRejected(this.reason, 'NOT_AVAILABLE'); };
  async capabilities() { return { ...NO_CAPS, notes: [this.reason] }; }
  async test() { return { ok: false, detail: this.reason, latencyMs: 0 }; }
  accounts = this.no; balances = this.no; positions = this.no; openOrders = this.no; orderByClientId = this.no; executions = this.no; place = this.no; cancel = this.no;
  async search() { return []; }
}
