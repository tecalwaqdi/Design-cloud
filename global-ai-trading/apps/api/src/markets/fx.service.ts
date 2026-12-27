import { Injectable } from '@nestjs/common';
import { TradingEnv } from '@prisma/client';
import { AppError } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { D, Decimal } from '../domain/decimal.js';

export interface FxInfo { rate: Decimal; source: string; status: string; at: Date }
@Injectable()
export class Fx {
  constructor(private db: Db) {}
  /** Converts through a stored pair, its inverse, or USD. Showing another currency never creates a real conversion. */
  async rate(from: string, to: string): Promise<FxInfo> {
    if (from === to) return { rate: D(1), source: 'IDENTITY', status: 'REALTIME', at: new Date() };
    const pair = async (a: string, b: string): Promise<FxInfo | null> => {
      if (a === b) return { rate: D(1), source: 'IDENTITY', status: 'REALTIME', at: new Date() };
      const x = await this.db.fxRate.findUnique({ where: { base_quote: { base: a, quote: b } } });
      if (x) return { rate: D(x.rate), source: x.source, status: x.status, at: x.at };
      const y = await this.db.fxRate.findUnique({ where: { base_quote: { base: b, quote: a } } });
      return y ? { rate: D(1).div(D(y.rate)), source: y.source, status: y.status, at: y.at } : null;
    };
    const d = await pair(from, to);
    if (d) return d;
    const [a, b] = [await pair(from, 'USD'), await pair('USD', to)];
    if (!a || !b) throw new AppError('FX_UNAVAILABLE', 409, { from, to });
    return { rate: a.rate.mul(b.rate), source: `${a.source}+${b.source}`, status: [a, b].some((x) => x.status === 'SIMULATED') ? 'SIMULATED' : a.status, at: a.at < b.at ? a.at : b.at };
  }
  /** Rate for a trading decision. Educational rates are refused outside the simulation. */
  async forTrading(from: string, to: string, env: TradingEnv) {
    const r = await this.rate(from, to);
    if (env !== 'SIMULATION' && r.status === 'SIMULATED') throw new AppError('FX_NOT_EXECUTABLE', 409, { from, to });
    return r;
  }
}
