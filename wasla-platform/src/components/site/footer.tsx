import Link from "next/link";
import { Mail, Phone, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";

export function SiteFooter({ categories, phone, email }: { categories: { slug: string; name: string }[]; phone: string; email: string }) {
  return (
    <footer className="relative overflow-hidden bg-navy-950 text-navy-200">
      <div className="bg-grid absolute inset-0 opacity-60" />
      <div className="absolute -left-32 -top-32 size-96 rounded-full bg-gold-500/10 blur-3xl" />
      <div className="relative mx-auto grid max-w-7xl gap-10 px-6 py-16 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo light />
          <p className="mt-5 max-w-sm text-sm leading-7 text-navy-300">منصة سعودية تربطك بموردي قطع غيار السيارات في مدينتك. طلب واحد، عروض متعددة، واختيارك أنت.</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {["مدى", "VISA", "Mastercard", "Apple Pay"].map((p) => (
              <span key={p} className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-bold tracking-wide text-white">{p}</span>
            ))}
          </div>
        </div>
        <div>
          <h4 className="mb-4 text-sm font-bold text-white">المنصة</h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link className="hover:text-gold-300" href="/parts">تصفح قطع الغيار</Link></li>
            <li><Link className="hover:text-gold-300" href="/request">إنشاء طلب</Link></li>
            <li><Link className="hover:text-gold-300" href="/my">طلباتي</Link></li>
            <li><Link className="hover:text-gold-300" href="/help">الأسئلة الشائعة</Link></li>
            <li><Link className="hover:text-gold-300" href="/supplier/login">بوابة الموردين</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-4 text-sm font-bold text-white">التصنيفات</h4>
          <ul className="space-y-2.5 text-sm">
            {categories.slice(0, 6).map((c) => (
              <li key={c.slug}><Link className="hover:text-gold-300" href={`/parts?category=${c.slug}`}>{c.name}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="mb-4 text-sm font-bold text-white">تواصل معنا</h4>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center gap-2"><Phone className="size-4 text-gold-400" /><span dir="ltr">{phone}</span></li>
            <li className="flex items-center gap-2"><Mail className="size-4 text-gold-400" />{email}</li>
            <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-gold-400" />مدفوعات آمنة عبر بوابة مرخصة</li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-6 py-5 text-xs text-navy-400 md:flex-row">
          <span>© {new Date().getFullYear()} وصلة — جميع الحقوق محفوظة</span>
          <span className="flex gap-5">
            <Link href="/terms" className="hover:text-white">الشروط والأحكام</Link>
            <Link href="/privacy" className="hover:text-white">سياسة الخصوصية</Link>
            <Link href="/refund" className="hover:text-white">سياسة الاسترداد</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
