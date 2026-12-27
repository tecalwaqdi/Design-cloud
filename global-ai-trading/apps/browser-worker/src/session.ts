import type { Browser, BrowserContext, Page } from 'playwright-core';

export type State = 'RUNNING' | 'NEEDS_OWNER' | 'OWNER_CONTROL' | 'STOPPED' | 'EXPIRED';
export interface Policy {
  id: string; startUrl: string; allowedDomains: string[]; allowedActions: string[]; sensitiveSelectors: string[]; expiresAt: string;
  fingerprint: { mustContain?: string[]; accountSelector?: string; accountText?: string; readSelectors?: Record<string, string>; draftSelectors?: Record<string, string> };
}
export class Refused extends Error { constructor(public code: string, public status = 409, public detail?: unknown) { super(code); } }

const SENSITIVE = ['input[type=password]', 'input[autocomplete="one-time-code"]', 'input[autocomplete*="cc-"]', 'input[name*="otp" i]', 'input[name*="pin" i]', 'input[id*="otp" i]', '[data-sensitive]'];
const CHALLENGE = 'iframe[src*="recaptcha"], iframe[src*="hcaptcha"], iframe[src*="challenges.cloudflare"], .g-recaptcha, .h-captcha, [data-sitekey]';

/** One isolated browser context for one account: its own cookies, no shared storage, downloads off, and a closed list of domains. */
export class Session {
  state: State = 'RUNNING';
  reason: string | null = null;
  private busy: Promise<unknown> = Promise.resolve();
  private constructor(readonly policy: Policy, private ctx: BrowserContext, private page: Page) {}

  static allowed(url: string, domains: string[]) {
    try { const u = new URL(url); return (u.protocol === 'https:' || ['127.0.0.1', 'localhost'].includes(u.hostname)) && domains.some((d) => u.hostname === d || u.hostname.endsWith(`.${d}`)); } catch { return false; }
  }
  static async open(browser: Browser, p: Policy) {
    const ctx = await browser.newContext({ acceptDownloads: false, serviceWorkers: 'block', viewport: { width: 1280, height: 800 }, permissions: [] });
    await ctx.route('**/*', (r) => { const u = r.request().url(); return u.startsWith('data:') || u.startsWith('blob:') || Session.allowed(u, p.allowedDomains) ? r.continue() : r.abort('blockedbyclient'); });
    await ctx.routeWebSocket(/.*/, (ws) => { if (Session.allowed(ws.url().replace(/^ws/, 'http'), p.allowedDomains)) ws.connectToServer(); else ws.close(); });
    const page = await ctx.newPage(), s = new Session(p, ctx, page);
    page.on('dialog', (d) => { d.dismiss().catch(() => undefined); s.stopFor('UNEXPECTED_DIALOG'); });
    ctx.on('page', (x) => { if (x !== page) x.close().catch(() => undefined); });
    await page.goto(p.startUrl, { waitUntil: 'domcontentloaded', timeout: 20_000 });
    await s.inspect();
    return s;
  }
  private stopFor(reason: string) { if (this.state === 'RUNNING') { this.state = 'NEEDS_OWNER'; this.reason = reason; } }
  private live() { if (Date.now() > +new Date(this.policy.expiresAt)) { this.state = 'EXPIRED'; throw new Refused('BROWSER_SESSION_EXPIRED', 410); } }
  private lock<T>(fn: () => Promise<T>): Promise<T> { const r = this.busy.then(fn, fn); this.busy = r.catch(() => undefined); return r; }

  /** Looks for anything that only the owner may answer, and for a page that is not the one that was approved. */
  async inspect() {
    if (this.state !== 'RUNNING') return this.view();
    const p = this.page, f = this.policy.fingerprint;
    if (!Session.allowed(p.url(), this.policy.allowedDomains)) this.stopFor('OUTSIDE_ALLOWED_DOMAIN');
    else if (await p.locator(CHALLENGE).count()) this.stopFor('CAPTCHA');
    else if (await p.locator('input[autocomplete="one-time-code"], input[name*="otp" i], input[id*="otp" i]').count()) this.stopFor('OTP');
    else if (await p.locator('input[type=password]').count()) this.stopFor('LOGIN_REQUIRED');
    else {
      const text = await p.locator('body').innerText({ timeout: 5000 }).catch(() => '');
      const missing = (f.mustContain ?? []).filter((m) => !text.includes(m));
      if (missing.length) this.stopFor('PAGE_CHANGED');
      else if (f.accountSelector) {
        const l = p.locator(f.accountSelector);
        const n = await l.count();
        if (n !== 1 || !f.accountText || (await l.innerText()).trim() !== f.accountText) this.stopFor('ACCOUNT_AMBIGUOUS');
      }
    }
    return this.view();
  }
  view() { return { id: this.policy.id, state: this.state, reason: this.reason, host: (() => { try { return new URL(this.page.url()).hostname; } catch { return ''; } })() }; }

  act(a: { action: string; draft?: Record<string, string> }) {
    return this.lock(async () => {
      this.live();
      if (a.action === 'SUBMIT') throw new Refused('BROWSER_SUBMIT_NOT_VERIFIED', 403);
      if (!this.policy.allowedActions.includes(a.action)) throw new Refused('BROWSER_ACTION_DENIED', 403);
      await this.inspect();
      if (this.state !== 'RUNNING') throw new Refused('BROWSER_NEEDS_OWNER', 409, this.reason);
      const f = this.policy.fingerprint;
      const one = async (sel: string, name: string) => { const l = this.page.locator(sel); if ((await l.count()) !== 1) { this.stopFor('PAGE_CHANGED'); throw new Refused('BROWSER_NEEDS_OWNER', 409, `PAGE_CHANGED: ${name}`); } return l; };
      if (a.action === 'READ') {
        const values: Record<string, string> = {};
        for (const [k, sel] of Object.entries(f.readSelectors ?? {})) values[k] = (await (await one(sel, k)).innerText({ timeout: 5000 })).trim().slice(0, 300);
        return { ...this.view(), values, at: new Date().toISOString() };
      }
      // A draft fills known fields once and reads them back. It never clicks, so it cannot send anything.
      const draft = a.draft ?? {}, sel = f.draftSelectors ?? {}, unknown = Object.keys(draft).filter((k) => !sel[k]);
      if (unknown.length || !Object.keys(draft).length) throw new Refused('BROWSER_DRAFT_FIELDS', 422, unknown);
      const written: Record<string, string> = {};
      for (const [k, v] of Object.entries(draft)) {
        const l = await one(sel[k], k);
        const kind = await l.evaluate((e) => (e instanceof HTMLSelectElement ? 'select' : e instanceof HTMLInputElement || e instanceof HTMLTextAreaElement ? ((e as HTMLInputElement).type === 'password' ? 'secret' : 'text') : 'other'));
        if (kind === 'secret' || kind === 'other') throw new Refused('BROWSER_DRAFT_FIELDS', 422, [k]);
        if (kind === 'select') await l.selectOption(v, { timeout: 5000 }); else await l.fill(v, { timeout: 5000 });
        written[k] = await l.inputValue();
        if (written[k] !== v) { this.stopFor('DRAFT_MISMATCH'); throw new Refused('BROWSER_NEEDS_OWNER', 409, 'DRAFT_MISMATCH'); }
      }
      return { ...this.view(), draft: written, submitted: false, note: 'راجع المسودة وأرسلها بنفسك' };
    });
  }
  /** The owner takes the mouse. The agent can do nothing until the session is given back and the page passes the check again. */
  takeover() { this.live(); this.state = 'OWNER_CONTROL'; this.reason = null; return this.view(); }
  handback() { return this.lock(async () => { this.live(); if (this.state !== 'OWNER_CONTROL') throw new Refused('NOT_IN_CONTROL'); this.state = 'RUNNING'; this.reason = null; return this.inspect(); }); }
  input(e: { type: string; x?: number; y?: number; text?: string; key?: string; dy?: number }) {
    return this.lock(async () => {
      this.live();
      if (this.state !== 'OWNER_CONTROL') throw new Refused('NOT_IN_CONTROL');
      const p = this.page;
      if (e.type === 'click') await p.mouse.click(e.x ?? 0, e.y ?? 0);
      else if (e.type === 'type') await p.keyboard.insertText(e.text ?? '');
      else if (e.type === 'key') await p.keyboard.press(e.key ?? 'Tab');
      else if (e.type === 'scroll') await p.mouse.wheel(0, e.dy ?? 0);
      return this.view();
    });
  }
  /** Sensitive fields are covered in every picture. Only the owner, while in control, sees the page as it is; typed secrets stay dots. */
  screenshot(owner: boolean) {
    return this.lock(async () => {
      const mask = [...SENSITIVE, ...this.policy.sensitiveSelectors].map((s) => this.page.locator(s));
      return this.page.screenshot({ type: 'png', timeout: 10_000, ...(owner && this.state === 'OWNER_CONTROL' ? {} : { mask, maskColor: '#222222' }) });
    });
  }
  async close() { this.state = this.state === 'EXPIRED' ? 'EXPIRED' : 'STOPPED'; await this.ctx.close().catch(() => undefined); }
}
