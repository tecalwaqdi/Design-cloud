"use client";
import { useActionState } from "react";
import { LogIn } from "lucide-react";
import { adminLogin } from "../actions";
import { Field, FormMessage, Input } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit";

export function AdminLoginForm() {
  const [state, action] = useActionState(adminLogin, null);
  return (
    <form action={action} className="space-y-4">
      <Field label="البريد الإلكتروني"><Input name="email" type="email" dir="ltr" autoComplete="username" required /></Field>
      <Field label="كلمة المرور"><Input name="password" type="password" dir="ltr" autoComplete="current-password" required /></Field>
      <FormMessage state={state} />
      <SubmitButton size="lg" variant="dark" className="w-full" pendingText="جارٍ الدخول..."><LogIn className="size-5" /> دخول</SubmitButton>
    </form>
  );
}
