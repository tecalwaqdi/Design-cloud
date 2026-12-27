import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { BrokerAdapter, BrokerRejected, BrokerUncertain, NO_CAPS } from '../adapter.js';
/**
 * MCP link, read only by construction: only tools named in the allow list and annotated readOnlyHint can be called.
 * Orders are refused here, because an MCP tool gives no verifiable execution contract.
 */
export class McpReadAdapter implements BrokerAdapter {
  readonly key = 'MCP';
  constructor(private url: string, private token: string | undefined, private allow: string[]) {
    if (!/^https:\/\//.test(url) && !/^http:\/\/(127\.0\.0\.1|localhost)(:|\/)/.test(url)) throw new BrokerRejected('MCP address must use https', 'INSECURE_URL');
  }
  private async with<T>(fn: (c: Client) => Promise<T>): Promise<T> {
    const c = new Client({ name: 'global-ai-trading', version: '0.1.0' });
    try {
      await c.connect(new StreamableHTTPClientTransport(new URL(this.url), { requestInit: { headers: this.token ? { authorization: `Bearer ${this.token}` } : {} } }) as any);
      return await fn(c);
    } catch (e: any) {
      if (e instanceof BrokerRejected) throw e;
      throw new BrokerUncertain(`MCP: ${e?.message ?? 'connection failed'}`);
    } finally { await c.close().catch(() => undefined); }
  }
  tools() { return this.with(async (c) => (await c.listTools()).tools.map((t) => ({ name: t.name, description: (t.description ?? '').slice(0, 300), readOnly: t.annotations?.readOnlyHint === true, allowed: this.allow.includes(t.name) }))); }
  callTool(name: string, args: Record<string, unknown>) {
    return this.with(async (c) => {
      const t = (await c.listTools()).tools.find((x) => x.name === name);
      if (!t || !this.allow.includes(name) || t.annotations?.readOnlyHint !== true) throw new BrokerRejected('tool is not on the read-only allow list', 'TOOL_DENIED');
      return c.callTool({ name, arguments: args });
    });
  }
  async capabilities() { return { ...NO_CAPS, read: true, notes: ['قراءة فقط عبر MCP'] }; }
  async test() { const t = Date.now(); const l = await this.tools(); return { ok: true, detail: `${l.length} أداة، منها ${l.filter((x) => x.allowed && x.readOnly).length} مسموحة للقراءة`, latencyMs: Date.now() - t }; }
  private no = async (): Promise<never> => { throw new BrokerRejected('غير متاح عبر MCP', 'NOT_AVAILABLE'); };
  accounts = this.no; balances = this.no; positions = this.no; openOrders = this.no; orderByClientId = this.no; executions = this.no; place = this.no; cancel = this.no;
  async search() { return []; }
}
