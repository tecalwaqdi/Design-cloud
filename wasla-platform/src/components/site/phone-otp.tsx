"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { MessageCircle, Pencil, ShieldCheck } from "lucide-react";
import { Input } from "@/components/ui/form";
import { Button } from "@/components/ui/button";

type Result = { ok?: string; error?: string; demoCode?: string };

export function PhoneOtp({
  send,
  verify,
  onVerified,
  askName,
  cta = "تحقق ومتابعة",
}: {
  send: (phone: string) => Promise<Result>;
  verify: (phone: string, code: string, name?: string) => Promise<Result>;
  onVerified: () => void;
  askName?: boolean;
  cta?: string;
}) {
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [msg, setMsg] = useState<Result | null>(null);
  const [demo, setDemo] = useState<string | undefined>();
  const [cooldown, setCooldown] = useState(0);
  const [pending, start] = useTransition();
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const doSend = () =>
    start(async () => {
      const r = await send(phone);
      setMsg(r);
      if (r.ok) {
        setStep("code");
        setDemo(r.demoCode);
        setCooldown(45);
        setTimeout(() => codeRef.current?.focus(), 50);
      }
    });

  const doVerify = () =>
    start(async () => {
      const r = await verify(phone, code, askName ? name : undefined);
      if (r.ok) onVerified();
      else setMsg(r);
    });

  return (
    <div className="space-y-4">
      {step === "phone" ? (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            doSend();
          }}
        >
          {askName && <Input placeholder="الاسم (اختياري)" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />}
          <div className="relative">
            <Input
              inputMode="tel"
              dir="ltr"
              placeholder="05XXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="h-13 pl-4 pr-24 text-left text-lg tracking-wider"
              autoComplete="tel"
              aria-label="رقم الجوال"
              required
            />
            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-navy-400">رقم الجوال</span>
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={pending || phone.length < 9}>
            <MessageCircle className="size-5" /> {pending ? "جارٍ الإرسال..." : "إرسال رمز التحقق عبر واتساب"}
          </Button>
        </form>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            doVerify();
          }}
        >
          <div className="flex items-center justify-between rounded-xl bg-navy-50 px-4 py-2.5 text-sm">
            <span className="text-navy-600">
              أُرسل الرمز إلى <b dir="ltr" className="text-navy-950">{phone}</b>
            </span>
            <button type="button" className="flex items-center gap-1 font-semibold text-navy-700 hover:text-navy-950" onClick={() => { setStep("phone"); setCode(""); setMsg(null); }}>
              <Pencil className="size-3.5" /> تعديل
            </button>
          </div>
          <Input
            ref={codeRef}
            inputMode="numeric"
            dir="ltr"
            maxLength={6}
            placeholder="• • • • • •"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className="h-14 text-center text-2xl font-bold tracking-[0.6em]"
            autoComplete="one-time-code"
            aria-label="رمز التحقق"
          />
          {demo && (
            <p className="rounded-xl bg-gold-50 px-4 py-2.5 text-center text-sm text-gold-800">
              بيئة تجريبية — الرمز: <b dir="ltr" className="tracking-widest">{demo}</b>
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={pending || code.length !== 6}>
            <ShieldCheck className="size-5" /> {pending ? "جارٍ التحقق..." : cta}
          </Button>
          <button type="button" disabled={cooldown > 0 || pending} onClick={doSend} className="w-full text-sm font-semibold text-navy-500 hover:text-navy-900 disabled:opacity-50">
            {cooldown > 0 ? `إعادة الإرسال بعد ${cooldown} ث` : "إعادة إرسال الرمز"}
          </button>
        </form>
      )}
      {msg?.error && <p className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">{msg.error}</p>}
    </div>
  );
}
