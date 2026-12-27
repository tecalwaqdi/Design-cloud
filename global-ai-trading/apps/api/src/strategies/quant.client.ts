import { Injectable } from '@nestjs/common';
import { config } from '../core/config.js';
import { AppError } from '../core/errors.js';
@Injectable()
export class Quant {
  private async post(path: string, body: unknown, ms: number) {
    let r: Response;
    try { r = await fetch(config().QUANT_URL + path, { method: 'POST', headers: { 'content-type': 'application/json', 'x-internal-token': config().INTERNAL_TOKEN }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) }); }
    catch { throw new AppError('QUANT_DOWN', 503); }
    if (r.status === 422) { const d = (await r.json() as any).detail; throw new AppError('QUANT_REJECTED', 422, typeof d === 'string' ? d : d.map((x: any) => ({ path: x.loc.slice(1).join('.'), message: x.msg }))); }
    if (!r.ok) throw new AppError('QUANT_DOWN', 503, r.status);
    return r;
  }
  private json = async (p: string, b: unknown, ms = 20_000): Promise<any> => (await this.post(p, b, ms)).json();
  validate = (rules: unknown) => this.json('/validate', rules);
  evaluate = (b: { rules: unknown; bars: unknown[]; inPosition: boolean }): Promise<{ signal: 'BUY' | 'SELL' | null; barAt: string; explain: any[] }> => this.json('/evaluate', b);
  backtest = (b: unknown) => this.json('/backtest', b, 120_000);
  technical = (bars: unknown[]) => this.json('/technical', { bars });
  pdf = async (d: unknown) => Buffer.from(await (await this.post('/pdf', d, 60_000)).arrayBuffer());
  async ok() { try { return (await fetch(config().QUANT_URL + '/health', { signal: AbortSignal.timeout(2000) })).ok; } catch { return false; } }
}
