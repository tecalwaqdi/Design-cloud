"use client";
import { useFormStatus } from "react-dom";
import { createContext, useContext, type ComponentProps } from "react";
import { Button } from "./button";

/** حالة الإرسال للنماذج التي تُرسل يدويًا (StatefulForm) */
export const PendingContext = createContext<boolean | null>(null);

export function SubmitButton({ children, pendingText, ...props }: ComponentProps<typeof Button> & { pendingText?: string }) {
  const status = useFormStatus();
  const ctx = useContext(PendingContext);
  const pending = ctx ?? status.pending;
  return (
    <Button type="submit" disabled={pending || props.disabled} aria-busy={pending} {...props}>
      {pending && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {pending ? (pendingText ?? "جارٍ التنفيذ...") : children}
    </Button>
  );
}
