"use client";
import { LogIn } from "lucide-react";
import { adminLogin } from "../actions";
import { Field, Input } from "@/components/ui/form";
import { StatefulForm } from "@/components/ui/stateful-form";
import { SubmitButton } from "@/components/ui/submit";

export function AdminLoginForm() {
  return (
    <StatefulForm action={adminLogin} className="space-y-4">
      <Field label="البريد الإلكتروني"><Input name="email" type="email" dir="ltr" autoComplete="username" required /></Field>
      <Field label="كلمة المرور"><Input name="password" type="password" dir="ltr" autoComplete="current-password" required /></Field>
      <SubmitButton size="lg" variant="dark" className="w-full" pendingText="جارٍ الدخول..."><LogIn className="size-5" /> دخول</SubmitButton>
    </StatefulForm>
  );
}
