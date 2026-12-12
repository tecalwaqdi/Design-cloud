const sar = new Intl.NumberFormat("ar-SA-u-nu-latn", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = new Intl.NumberFormat("ar-SA-u-nu-latn");
const dateFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", { day: "numeric", month: "short", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

type Num = number | string | { toString(): string } | null | undefined;
export const money = (v: Num) => `${sar.format(Number(v === null || v === undefined ? 0 : String(v)))} ر.س`;
export const number = (v: number) => num.format(v);
export const date = (d: Date | string | null | undefined) => (d ? dateFmt.format(new Date(d)) : "—");
export const dateTime = (d: Date | string | null | undefined) => (d ? dateTimeFmt.format(new Date(d)) : "—");

export function timeAgo(d: Date | string) {
  const diff = (Date.now() - new Date(d).getTime()) / 1000;
  if (diff < 60) return "الآن";
  if (diff < 3600) return `قبل ${Math.floor(diff / 60)} د`;
  if (diff < 86400) return `قبل ${Math.floor(diff / 3600)} س`;
  return `قبل ${Math.floor(diff / 86400)} يوم`;
}

export function timeLeft(d: Date | string) {
  const diff = (new Date(d).getTime() - Date.now()) / 1000;
  if (diff <= 0) return "منتهي";
  if (diff < 3600) return `${Math.ceil(diff / 60)} دقيقة`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} ساعة`;
  return `${Math.floor(diff / 86400)} يوم`;
}

export function maskPhone(p: string) {
  if (p.length < 6) return p;
  return `${p.slice(0, 4)}•••${p.slice(-3)}`;
}
