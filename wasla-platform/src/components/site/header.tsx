"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ClipboardList, Menu, Search, User, X, ChevronDown } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { PartArt } from "@/components/illustrations/part-art";
import { cn } from "@/lib/utils";
import { useCart } from "./cart";

type Cat = { slug: string; name: string; illustration: string };

export function SiteHeader({ categories, signedIn }: { categories: Cat[]; signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [mega, setMega] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [q, setQ] = useState("");
  const pathname = usePathname();
  const router = useRouter();
  const { items, ready, lastAdded } = useCart();
  const count = items.length;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    setOpen(false);
    setMega(false);
  }, [pathname]);

  const nav = [
    { href: "/", label: "الرئيسية" },
    { href: "/parts", label: "قطع الغيار" },
    { href: "/my", label: "طلباتي" },
    { href: "/help", label: "المساعدة" },
  ];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(q.trim() ? `/parts?q=${encodeURIComponent(q.trim())}` : "/parts");
  };

  return (
    <header className={cn("sticky top-0 z-40 transition-all duration-300", scrolled ? "bg-white/85 shadow-soft backdrop-blur-xl" : "bg-white")}>
      <div className="hidden bg-navy-950 text-[12.5px] text-navy-200 md:block">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-6">
          <span className="flex items-center gap-2">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
            </span>
            موردون نشطون الآن في الرياض • جدة • الدمام • الخبر
          </span>
          <span className="flex items-center gap-5">
            <Link href="/help" className="hover:text-white">الأسئلة الشائعة</Link>
            <Link href="/terms" className="hover:text-white">الشروط والأحكام</Link>
            <Link href="/supplier/login" className="hover:text-white">دخول الموردين</Link>
          </span>
        </div>
      </div>
      <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-4 px-4 md:px-6">
        <button className="grid size-10 place-items-center rounded-xl text-navy-800 hover:bg-navy-50 lg:hidden" onClick={() => setOpen(true)} aria-label="القائمة">
          <Menu className="size-6" />
        </button>
        <Link href="/" aria-label="وصلة — الرئيسية" className="shrink-0">
          <Logo />
        </Link>
        <nav className="mr-6 hidden items-center gap-1 lg:flex">
          {nav.slice(0, 1).map((n) => (
            <NavLink key={n.href} {...n} active={pathname === n.href} />
          ))}
          <div className="relative" onMouseEnter={() => setMega(true)} onMouseLeave={() => setMega(false)}>
            <Link href="/parts" className={cn("flex items-center gap-1 rounded-xl px-3.5 py-2 text-[15px] font-semibold transition", pathname.startsWith("/parts") ? "text-navy-950" : "text-navy-500 hover:text-navy-950")}>
              قطع الغيار <ChevronDown className={cn("size-4 transition", mega && "rotate-180")} />
            </Link>
            <AnimatePresence>
              {mega && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: 0.18 }}
                  className="absolute right-0 top-full w-[620px] pt-3"
                >
                  <div className="grid grid-cols-2 gap-1 rounded-2xl border border-navy-100 bg-white p-3 shadow-lift">
                    {categories.map((c) => (
                      <Link key={c.slug} href={`/parts?category=${c.slug}`} className="group flex items-center gap-3 rounded-xl p-2.5 transition hover:bg-navy-50">
                        <span className="grid size-12 place-items-center rounded-xl bg-surface transition group-hover:bg-white">
                          <PartArt name={c.illustration} className="size-10 transition group-hover:scale-110" />
                        </span>
                        <span className="text-sm font-semibold text-navy-800">{c.name}</span>
                      </Link>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {nav.slice(2).map((n) => (
            <NavLink key={n.href} {...n} active={pathname.startsWith(n.href)} />
          ))}
        </nav>
        <form onSubmit={submit} className="relative mr-auto hidden max-w-sm flex-1 md:block">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 size-4.5 -translate-y-1/2 text-navy-300" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث: فحمات، رديتر، بطارية..."
            className="h-11 w-full rounded-xl border border-navy-100 bg-surface pr-10 pl-3 text-sm outline-none transition focus:border-gold-500 focus:bg-white focus:ring-4 focus:ring-gold-500/15"
            aria-label="بحث عن قطعة"
          />
        </form>
        <div className="mr-auto flex items-center gap-2 md:mr-0">
          <Link href={signedIn ? "/my" : "/login"} className="hidden h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-navy-700 hover:bg-navy-50 sm:flex" aria-label="حسابي">
            <User className="size-5" />
            <span className="hidden xl:inline">{signedIn ? "حسابي" : "دخول"}</span>
          </Link>
          <Link href="/request" className="relative flex h-11 items-center gap-2 rounded-xl bg-navy-900 px-4 text-sm font-bold text-white shadow-soft transition hover:bg-navy-800" aria-label="طلبي">
            <ClipboardList className="size-5" />
            <span className="hidden sm:inline">طلبي</span>
            {ready && count > 0 && (
              <motion.span
                key={lastAdded}
                initial={{ scale: 0.4 }}
                animate={{ scale: [1.4, 1] }}
                className="absolute -left-1.5 -top-1.5 grid size-6 place-items-center rounded-full bg-gold-500 text-xs font-extrabold text-navy-950 ring-2 ring-white"
              >
                {count}
              </motion.span>
            )}
          </Link>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-navy-950/50 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="fixed inset-y-0 right-0 z-50 flex w-[86%] max-w-sm flex-col bg-white shadow-lift lg:hidden"
            >
              <div className="flex items-center justify-between border-b border-navy-100 p-4">
                <Logo />
                <button onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-xl hover:bg-navy-50" aria-label="إغلاق">
                  <X className="size-5" />
                </button>
              </div>
              <form onSubmit={submit} className="relative p-4">
                <Search className="pointer-events-none absolute right-7 top-1/2 size-4.5 -translate-y-1/2 text-navy-300" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن قطعة" className="h-11 w-full rounded-xl border border-navy-100 bg-surface pr-10 pl-3 text-sm outline-none focus:border-gold-500" />
              </form>
              <nav className="flex-1 overflow-y-auto px-3 pb-6">
                {nav.map((n) => (
                  <Link key={n.href} href={n.href} className="block rounded-xl px-3 py-3 text-base font-semibold text-navy-800 hover:bg-navy-50">
                    {n.label}
                  </Link>
                ))}
                <p className="mt-4 px-3 pb-2 text-xs font-bold text-navy-400">التصنيفات</p>
                <div className="grid grid-cols-2 gap-2">
                  {categories.map((c) => (
                    <Link key={c.slug} href={`/parts?category=${c.slug}`} className="flex flex-col items-center gap-1 rounded-xl bg-surface p-3 text-center text-xs font-semibold text-navy-700">
                      <PartArt name={c.illustration} className="size-12" />
                      {c.name}
                    </Link>
                  ))}
                </div>
              </nav>
              <div className="border-t border-navy-100 p-4">
                <Link href={signedIn ? "/my" : "/login"} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-navy-900 font-bold text-white">
                  <User className="size-5" /> {signedIn ? "حسابي وطلباتي" : "تسجيل الدخول"}
                </Link>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}

function NavLink({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link href={href} className={cn("relative rounded-xl px-3.5 py-2 text-[15px] font-semibold transition", active ? "text-navy-950" : "text-navy-500 hover:text-navy-950")}>
      {label}
      {active && <motion.span layoutId="nav-underline" className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-gold-500" />}
    </Link>
  );
}
