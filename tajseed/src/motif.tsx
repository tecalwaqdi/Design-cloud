import { Icon } from './core'

/** نجمة هندسية من الزخرفة الإسلامية: أربعة مربعات تدور حول مركز واحد */
export const Rosette = ({ className = '' }: { className?: string }) => <svg className={'rosette ' + className} viewBox="-90 -90 180 180" fill="none" stroke="currentColor" aria-hidden>{[0, 22.5, 45, 67.5].map(a => <rect key={a} x="-60" y="-60" width="120" height="120" transform={`rotate(${a})`} />)}<circle r="85" /><circle r="46" /></svg>
export const Emblem = ({ icon, on = true, size = 40 }: { icon: string; on?: boolean; size?: number }) => <span className={'emblem' + (on ? ' on' : '')}><Rosette /><Icon n={icon} size={size} /></span>
/** حلقة تكتمل بنقاط اليوم */
