"use client";
import Link from "next/link";
import { Car, X } from "lucide-react";
import { useCart } from "./cart";

export function VehicleChip() {
  const { vehicle, setVehicle, ready } = useCart();
  if (!ready) return <div className="skeleton h-11 w-56 rounded-xl" />;
  if (!vehicle)
    return (
      <Link href="/request" className="flex h-11 items-center gap-2 rounded-xl border border-dashed border-navy-300 bg-white px-4 text-sm font-semibold text-navy-600 hover:border-gold-500 hover:text-navy-900">
        <Car className="size-4.5" /> حدد سيارتك
      </Link>
    );
  return (
    <span className="flex h-11 items-center gap-2 rounded-xl bg-navy-900 pr-4 pl-1.5 text-sm font-semibold text-white">
      <Car className="size-4.5 text-gold-400" />
      {vehicle.label ?? "سيارتك"}
      {vehicle.engine && <span className="text-navy-300">• {vehicle.engine}</span>}
      <button onClick={() => setVehicle(null)} className="grid size-8 place-items-center rounded-lg hover:bg-white/10" aria-label="إزالة السيارة">
        <X className="size-4" />
      </button>
    </span>
  );
}
