'use client';
import { useQuery, UseQueryOptions } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api';

export const useApi = <T = any>(path: string | null, o: Partial<UseQueryOptions<T>> = {}) => useQuery<T>({ queryKey: [path], queryFn: () => api<T>(path!), enabled: !!path, ...o } as UseQueryOptions<T>);
export interface Me { id: string; name: string; email: string; isOwner: boolean; locale: 'ar' | 'en'; totpEnabled: boolean; permissions: Record<string, boolean>; features: Record<string, boolean>; profile: { reportingCurrency: string; timezone: string; country: string }; maintenance: { enabled: boolean; message: string }; deployEnv: string; dashboard: any; passkeys: any[]; recoveryCodesLeft: number; vapidPublic: string | null; sessionId: string }
export interface Acc { id: string; name: string; env: 'SIMULATION' | 'PAPER' | 'LIVE'; baseCurrency: string; readOnly: boolean; frozen: boolean; frozenReason: string | null; externalId: string; lastReconciledAt: string | null; lastReconcileOk: boolean | null; liveEnabledAt: string | null; limits: { version: number } | null; connection: { id: string; brokerId: string; status: string; statusReason: string | null; method: string; broker: { name: string; nameAr: string; adapterKey: string } } }
interface Panel { me: Me; can: (p: string) => boolean; accounts: Acc[]; account: Acc | undefined; pick: (id: string) => void }
const Ctx = createContext<Panel>(null as never);
export const usePanel = () => useContext(Ctx);
export function PanelProvider({ me, children }: { me: Me; children: React.ReactNode }) {
  const accounts = useApi<Acc[]>(me.permissions['accounts:view'] ? 'accounts' : null).data;
  const [id, setId] = useState<string | null>(null);
  useEffect(() => { try { setId(localStorage.getItem('gat.account')); } catch { /* storage is off */ } }, []);
  const v = useMemo<Panel>(() => { const l = accounts ?? []; return { me, can: (p) => !!me.permissions[p], accounts: l, account: l.find((a) => a.id === id) ?? l[0], pick: (x) => { setId(x); try { localStorage.setItem('gat.account', x); } catch { /* storage is off */ } } }; }, [me, accounts, id]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
