'use client';
import { SettingsList } from '@/components/schema-form';
import { Card, PageHead, Pick, Q, Switch, Tabs, useAct } from '@/components/ui';
import { api } from '@/lib/api';
import { useApi, usePanel } from '@/lib/data';
import { useI18n } from '@/lib/i18n';
import { roleLabel } from '@/lib/labels';

export default function Page() { const { t } = useI18n(); return <><PageHead title={t('الإعدادات', 'Settings')} note={t('كل تغيير يُراجع أثره قبل الحفظ ويمكن التراجع عنه. لا يستطيع أي إعداد تفعيل التداول الحقيقي أو إعادة تفويض مسحوب.', 'You review each change before saving and can go back. No setting can turn on live trading or restore a withdrawn mandate.')} /><Tabs tabs={[{ id: 'settings', label: t('التشغيل', 'Operation'), body: <SettingsList keys={(k) => !k.startsWith('security.')} /> }, { id: 'features', label: t('الميزات', 'Features'), body: <Features /> }]} /></>; }
function Features() {
  const { t, env, lang } = useI18n(), { can } = usePanel(), q = useApi<any[]>('features'), r = useApi<any>(can('users:view') ? 'roles' : null), save = useAct((f: any) => api(`features/${f.key}`, 'PUT', { envs: f.envs, roles: f.roles, userIds: f.userIds, enabled: f.enabled }), { ok: t('حُفظت الميزة.', 'Feature saved.') }), no = !can('settings:manage') && t('خارج صلاحيتك', 'Not permitted'), N: Record<string, string> = { agents: 'Agents', browser: 'Browser sessions', faults: 'Failure drills' };
  return <Card title={t('الميزات حسب البيئة والدور', 'Features by environment and role')} note={t('بلا دور محدد تكون الميزة للجميع.', 'With no role chosen, the feature is for everyone.')}><Q q={q}>{(l) => <ul className="divide-y">{l.map((f) => <li key={f.key} className="grid gap-3 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)]"><Switch checked={f.enabled} onChange={(enabled) => save.mutate({ ...f, enabled })} label={lang === 'ar' ? f.label : (N[f.key] ?? f.key)} why={no} /><Pick options={['SIMULATION', 'PAPER', 'LIVE'].map((e) => ({ id: e, label: env(e) }))} value={f.envs} onChange={(envs) => !no && save.mutate({ ...f, envs })} /><Pick options={(r.data?.roles ?? []).map((x: any) => ({ id: x.key, label: roleLabel(x, lang) }))} value={f.roles} onChange={(roles) => !no && save.mutate({ ...f, roles })} /></li>)}</ul>}</Q></Card>;
}
