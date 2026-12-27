import Anthropic from '@anthropic-ai/sdk';
import { Injectable } from '@nestjs/common';
import { AiProvider } from '@prisma/client';
import { Audit } from '../core/audit.service.js';
import { AppError, notFound } from '../core/errors.js';
import { Db } from '../core/prisma.service.js';
import { Vault } from '../core/vault.service.js';
import { periodStart } from '../domain/calendar.js';
import { D } from '../domain/decimal.js';
import { redactText } from '../domain/redact.js';
import { assertPublicUrl } from '../markets/safe-url.js';
import { Settings } from '../settings/settings.service.js';

export type DataClass = 'PUBLIC_MARKET' | 'NEWS' | 'PORTFOLIO';
export interface AiRequest { system: string; prompt: string; schema: Record<string, unknown>; data: DataClass[]; agentId?: string; agentDailyBudgetUsd?: number; providerId?: string | null }
export interface AiAnswer { json: any; provider: string; model: string; inputTokens: number; outputTokens: number; costUsd: number }
interface Raw { text: string; inputTokens: number; outputTokens: number }
/** The provider answered and was paid for, but the answer cannot be used. */
class Unusable extends Error { constructor(m: string, public usage: Raw) { super(m); } }

const DEFAULT_URL: Record<string, string> = { OPENAI: 'https://api.openai.com/v1', GEMINI: 'https://generativelanguage.googleapis.com/v1beta' };

/**
 * The only way to a model. It receives text and returns text checked against a schema: no tools, no keys,
 * no broker access. Everything else on this platform works when no provider is configured.
 */
@Injectable()
export class AiGateway {
  constructor(private db: Db, private vault: Vault, private audit: Audit, private settings: Settings) {}

  /** Replaced in tests, so no test ever calls a paid service. */
  protected fetcher: typeof fetch = (...a) => fetch(...a);
  useFetch(f: typeof fetch) { this.fetcher = f; }

  private async spent(where: { providerId?: string; agentId?: string }, from: Date) {
    return Number((await this.db.aiUsage.aggregate({ where: { ...where, at: { gte: from } }, _sum: { costUsd: true } }))._sum.costUsd ?? 0);
  }
  private price(p: AiProvider, i: number, o: number) { return D(p.inputUsdPerM).mul(i).plus(D(p.outputUsdPerM).mul(o)).div(1_000_000).toNumber(); }

  /** Providers that are allowed to receive this kind of data. A provider that is not allowed is never used, not even as a fallback. */
  async route(r: AiRequest) {
    const all = await this.db.aiProvider.findMany({ where: { enabled: true, secretId: { not: null } }, orderBy: { priority: 'asc' } });
    const first = r.providerId ? all.find((p) => p.id === r.providerId) : all[0];
    const list = [first, ...all.filter((p) => p !== first && p.allowFallbackFrom)].filter((p): p is AiProvider => !!p);
    return list.filter((p) => r.data.every((d) => p.allowedData.includes(d)));
  }

  async ask(r: AiRequest): Promise<AiAnswer> {
    const list = await this.route(r);
    if (!list.length) throw new AppError('NO_AI_PROVIDER', 409, { data: r.data });
    const tz = (await this.settings.get('general.profile')).timezone, now = new Date();
    const errors: string[] = [];
    for (const p of list) {
      const system = `${r.system}\n${p.instructions}`.trim(), prompt = r.prompt.slice(0, p.maxInputChars);
      const worst = this.price(p, Math.ceil((system.length + prompt.length) / 2), p.maxOutputTokens);
      const day = periodStart(now, tz, 'DAY'), month = periodStart(now, tz, 'MONTH');
      if ((await this.spent({ providerId: p.id }, day)) + worst > Number(p.dailyBudgetUsd)) { errors.push(`${p.name}: DAILY_BUDGET`); continue; }
      if ((await this.spent({ providerId: p.id }, month)) + worst > Number(p.monthlyBudgetUsd)) { errors.push(`${p.name}: MONTHLY_BUDGET`); continue; }
      if (r.agentId && r.agentDailyBudgetUsd !== undefined && (await this.spent({ agentId: r.agentId }, day)) + worst > r.agentDailyBudgetUsd) throw new AppError('AGENT_BUDGET', 409, { worstCaseUsd: worst });
      for (let n = 0; n < Math.max(1, p.maxAttempts); n++) {
        try {
          const raw = await this.call(p, system, prompt, r.schema);
          const costUsd = this.price(p, raw.inputTokens, raw.outputTokens);
          let json: any;
          try { json = JSON.parse(raw.text); } catch { throw new Unusable('the answer is not valid JSON', raw); }
          await this.db.aiUsage.create({ data: { providerId: p.id, agentId: r.agentId, inputTokens: raw.inputTokens, outputTokens: raw.outputTokens, costUsd, ok: true } });
          return { json, provider: p.name, model: p.model, inputTokens: raw.inputTokens, outputTokens: raw.outputTokens, costUsd };
        } catch (e: any) {
          const u = e instanceof Unusable ? e.usage : { inputTokens: 0, outputTokens: 0 };
          const msg = redactText(String(e?.code === undefined ? e?.message : `${e.code} ${e.message}`)).slice(0, 300);
          await this.db.aiUsage.create({ data: { providerId: p.id, agentId: r.agentId, inputTokens: u.inputTokens, outputTokens: u.outputTokens, costUsd: this.price(p, u.inputTokens, u.outputTokens), ok: false, error: msg } });
          errors.push(`${p.name}: ${msg}`);
          if (e?.status && [400, 401, 403, 404].includes(e.status)) break; // repeating these cannot help
        }
      }
    }
    throw new AppError('AI_UNAVAILABLE', 503, errors);
  }

  private async call(p: AiProvider, system: string, prompt: string, schema: Record<string, unknown>): Promise<Raw> {
    const apiKey = (await this.vault.use(p.secretId, 'ai-gateway')).apiKey;
    if (!apiKey) throw new AppError('SECRET_MISSING', 409);
    if (p.baseUrl) await assertPublicUrl(p.baseUrl, { allowLocal: true });
    if (p.kind === 'ANTHROPIC') return this.anthropic(p, apiKey, system, prompt, schema);
    const base = (p.baseUrl ?? DEFAULT_URL[p.kind])?.replace(/\/$/, '');
    if (!base) throw new AppError('BASE_URL_REQUIRED', 422);
    const post = async (url: string, headers: Record<string, string>, body: unknown) => {
      const r = await this.fetcher(url, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(p.timeoutMs), headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
      const text = await r.text();
      if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}: ${text.slice(0, 200)}`), { status: r.status });
      return JSON.parse(text);
    };
    if (p.kind === 'GEMINI') {
      const j = await post(`${base}/models/${encodeURIComponent(p.model)}:generateContent`, { 'x-goog-api-key': apiKey }, { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: p.maxOutputTokens, responseMimeType: 'application/json', responseJsonSchema: schema } });
      const u = j.usageMetadata ?? {}, raw = { text: (j.candidates?.[0]?.content?.parts ?? []).filter((x: any) => !x.thought).map((x: any) => x.text ?? '').join(''), inputTokens: u.promptTokenCount ?? 0, outputTokens: (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0) };
      if (j.candidates?.[0]?.finishReason !== 'STOP') throw new Unusable(`stopped: ${j.candidates?.[0]?.finishReason ?? 'no answer'}`, raw);
      return raw;
    }
    const j = await post(`${base}/chat/completions`, { authorization: `Bearer ${apiKey}` }, {
      model: p.model, messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }], [p.kind === 'OPENAI' ? 'max_completion_tokens' : 'max_tokens']: p.maxOutputTokens,
      response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema } },
    });
    const c = j.choices?.[0], raw = { text: c?.message?.content ?? '', inputTokens: j.usage?.prompt_tokens ?? 0, outputTokens: j.usage?.completion_tokens ?? 0 };
    if (c?.message?.refusal) throw new Unusable('the provider declined', raw);
    if (c?.finish_reason !== 'stop') throw new Unusable(`stopped: ${c?.finish_reason ?? 'no answer'}`, raw);
    return raw;
  }

  /** https://platform.claude.com/docs : structured output, explicit effort, and a server-side fallback when a request is declined. */
  private async anthropic(p: AiProvider, apiKey: string, system: string, prompt: string, schema: Record<string, unknown>): Promise<Raw> {
    const client = new Anthropic({ apiKey, authToken: null, baseURL: p.baseUrl ?? 'https://api.anthropic.com', maxRetries: 0, timeout: p.timeoutMs, fetch: this.fetcher as any });
    // Only the current large models accept a server-side fallback.
    const fallback = /^claude-(opus|sonnet|fable)-5-[1-9]/.test(p.model) || p.model === 'claude-opus-5';
    const m = await client.beta.messages.create({
      model: p.model, max_tokens: p.maxOutputTokens, system, messages: [{ role: 'user', content: prompt }],
      output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
      ...(fallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
    });
    const raw = { text: m.content.map((b) => (b.type === 'text' ? b.text : '')).join(''), inputTokens: m.usage.input_tokens + (m.usage.cache_creation_input_tokens ?? 0) + (m.usage.cache_read_input_tokens ?? 0), outputTokens: m.usage.output_tokens };
    if (m.stop_reason !== 'end_turn') throw new Unusable(`stopped: ${m.stop_reason}`, raw);
    return raw;
  }

  async test(id: string, actor: string, traceId: string) {
    const p = await this.db.aiProvider.findUnique({ where: { id } });
    if (!p) throw notFound('provider');
    const t = Date.now();
    let ok = false, detail = '';
    try {
      const r = await this.call(p, 'Answer with the requested JSON only.', 'Return ok = true.', { type: 'object', properties: { ok: { type: 'boolean' } }, required: ['ok'], additionalProperties: false });
      await this.db.aiUsage.create({ data: { providerId: id, inputTokens: r.inputTokens, outputTokens: r.outputTokens, costUsd: this.price(p, r.inputTokens, r.outputTokens), ok: true } });
      ok = JSON.parse(r.text).ok === true; detail = ok ? 'OK' : 'UNEXPECTED_ANSWER';
    } catch (e: any) { detail = redactText(String(e?.message ?? e)).slice(0, 300); }
    await this.db.aiProvider.update({ where: { id }, data: { lastTestAt: new Date(), lastTestResult: detail } });
    await this.audit.log({ traceId, actor, action: 'ai.provider_tested', target: id, data: { ok, detail } });
    return { ok, detail, latencyMs: Date.now() - t };
  }

  async usage(from: Date) {
    const rows = await this.db.aiUsage.groupBy({ by: ['providerId', 'agentId', 'ok'], where: { at: { gte: from } }, _sum: { inputTokens: true, outputTokens: true, costUsd: true }, _count: true });
    return rows.map((r) => ({ providerId: r.providerId, agentId: r.agentId, ok: r.ok, calls: r._count, inputTokens: r._sum.inputTokens ?? 0, outputTokens: r._sum.outputTokens ?? 0, costUsd: Number(r._sum.costUsd ?? 0) }));
  }
}
