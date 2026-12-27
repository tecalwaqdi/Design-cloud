import { Icon } from './core'

/** نجمة هندسية من الزخرفة الإسلامية: أربعة مربعات تدور حول مركز واحد */
export const Rosette = ({ className = '' }: { className?: string }) => <svg className={'rosette ' + className} viewBox="-90 -90 180 180" fill="none" stroke="currentColor" aria-hidden>{[0, 22.5, 45, 67.5].map(a => <rect key={a} x="-60" y="-60" width="120" height="120" transform={`rotate(${a})`} />)}<circle r="85" /><circle r="46" /></svg>
export const Emblem = ({ icon, on = true, size = 40 }: { icon: string; on?: boolean; size?: number }) => <span className={'emblem' + (on ? ' on' : '')}><Rosette /><Icon n={icon} size={size} /></span>
/** حلقة تكتمل بنقاط اليوم */
export const Ring = ({ value, goal }: { value: number; goal: number }) => <span className="ring" role="img" aria-label={`${value} من ${goal} نقطة اليوم`}><svg viewBox="0 0 72 72" aria-hidden><circle cx="36" cy="36" r="31" /><circle className="on" cx="36" cy="36" r="31" pathLength="100" strokeDasharray={`${Math.min(100, value / goal * 100)} 100`} transform="rotate(-90 36 36)" /></svg><b className="num">{value}</b></span>
