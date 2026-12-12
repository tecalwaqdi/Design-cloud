"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type CartItem = { partId: string; slug: string; name: string; illustration: string; imageUrl?: string | null; quantity: number; note?: string };
export type Vehicle = { makeId: string; modelId: string; year: number; engine?: string; label?: string };

type CartState = {
  items: CartItem[];
  vehicle: Vehicle | null;
  ready: boolean;
  add: (item: Omit<CartItem, "quantity"> & { quantity?: number }) => void;
  remove: (partId: string) => void;
  setQty: (partId: string, q: number) => void;
  setNote: (partId: string, note: string) => void;
  setVehicle: (v: Vehicle | null) => void;
  clear: () => void;
  has: (partId: string) => boolean;
  lastAdded: number;
};

const Ctx = createContext<CartState | null>(null);
const KEY = "wasla.request.v1";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [vehicle, setVehicleState] = useState<Vehicle | null>(null);
  const [ready, setReady] = useState(false);
  const [lastAdded, setLastAdded] = useState(0);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { items?: CartItem[]; vehicle?: Vehicle | null };
        if (Array.isArray(parsed.items)) setItems(parsed.items.filter((i) => i && typeof i.partId === "string"));
        if (parsed.vehicle && typeof parsed.vehicle.makeId === "string") setVehicleState(parsed.vehicle);
      }
    } catch {
      /* تجاهل بيانات تالفة */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify({ items, vehicle }));
  }, [items, vehicle, ready]);

  const add = useCallback<CartState["add"]>((item) => {
    setItems((prev) => {
      const found = prev.find((p) => p.partId === item.partId);
      if (found) return prev.map((p) => (p.partId === item.partId ? { ...p, quantity: Math.min(20, p.quantity + (item.quantity ?? 1)) } : p));
      if (prev.length >= 10) return prev;
      return [...prev, { ...item, quantity: item.quantity ?? 1 }];
    });
    setLastAdded(Date.now());
  }, []);

  const value = useMemo<CartState>(
    () => ({
      items,
      vehicle,
      ready,
      lastAdded,
      add,
      remove: (id) => setItems((prev) => prev.filter((p) => p.partId !== id)),
      setQty: (id, q) => setItems((prev) => prev.map((p) => (p.partId === id ? { ...p, quantity: Math.max(1, Math.min(20, q)) } : p))),
      setNote: (id, note) => setItems((prev) => prev.map((p) => (p.partId === id ? { ...p, note: note.slice(0, 200) } : p))),
      setVehicle: setVehicleState,
      clear: () => setItems([]),
      has: (id) => items.some((p) => p.partId === id),
    }),
    [items, vehicle, ready, lastAdded, add],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used within CartProvider");
  return c;
}
