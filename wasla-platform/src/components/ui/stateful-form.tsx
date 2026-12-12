"use client";
import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import { PendingContext } from "./submit";
import { FormMessage } from "./form";

type State = { ok?: string; error?: string } | null;
type Action<S extends State> = (prev: S | null, fd: FormData) => Promise<S>;

/**
 * نموذج يرسل لإجراء خادمي دون إعادة ضبط الحقول تلقائيًا عند الخطأ
 * (React 19 يعيد ضبط النماذج المرسلة عبر الخاصية action).
 */
export function StatefulForm<S extends State>({
  action,
  children,
  className,
  onSuccess,
  resetOnSuccess,
  showMessage = true,
}: {
  action: Action<S>;
  children: ReactNode;
  className?: string;
  onSuccess?: (s: S) => void;
  resetOnSuccess?: boolean;
  showMessage?: boolean;
}) {
  const [state, dispatch, pending] = useActionState<S | null, FormData>(action, null);
  const ref = useRef<HTMLFormElement>(null);
  const cb = useRef(onSuccess);
  cb.current = onSuccess;
  useEffect(() => {
    if (state?.ok) {
      if (resetOnSuccess) ref.current?.reset();
      cb.current?.(state);
    }
  }, [state, resetOnSuccess]);
  return (
    <form
      ref={ref}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => dispatch(fd));
      }}
    >
      <PendingContext.Provider value={pending}>
        {children}
        {showMessage && <FormMessage state={state} />}
      </PendingContext.Provider>
    </form>
  );
}
