"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function AutoRedirect({ to, ms = 2500, refresh }: { to?: string; ms?: number; refresh?: boolean }) {
  const router = useRouter();
  useEffect(() => {
    const t = setTimeout(() => (refresh ? router.refresh() : to && router.replace(to)), ms);
    return () => clearTimeout(t);
  }, [to, ms, refresh, router]);
  return null;
}
