import { lookup } from 'node:dns/promises';
import ipaddr from 'ipaddr.js';
import { config } from '../core/config.js';
import { AppError } from '../core/errors.js';

/** Addresses entered in the panel may only reach public https hosts, never this server's own network. */
export async function assertPublicUrl(raw: string, o: { allowLocal?: boolean } = {}) {
  let u: URL;
  try { u = new URL(raw); } catch { throw new AppError('BAD_URL', 422); }
  if (u.username || u.password) throw new AppError('BAD_URL', 422);
  const local = ['localhost', '127.0.0.1', 'host.docker.internal'].includes(u.hostname);
  // A model running on the owner's own machine is legitimate for AI, but not for feeds.
  if (local && o.allowLocal && config().DEPLOY_ENV !== 'production') return u;
  if (u.protocol !== 'https:') throw new AppError('HTTPS_REQUIRED', 422);
  const host = u.hostname.replace(/^\[|\]$/g, '');
  const ips = ipaddr.isValid(host) ? [host] : (await lookup(host, { all: true }).catch(() => { throw new AppError('HOST_NOT_FOUND', 422, host); })).map((x) => x.address);
  if (ips.some((ip) => ipaddr.process(ip).range() !== 'unicast')) throw new AppError('PRIVATE_ADDRESS', 422, host);
  return u;
}
