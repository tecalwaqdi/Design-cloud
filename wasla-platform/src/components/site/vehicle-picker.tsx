"use client";
import { useMemo } from "react";
import { Select } from "@/components/ui/form";
import { cn } from "@/lib/utils";

export type MakeOption = { id: string; name: string; models: { id: string; name: string; yearFrom: number; yearTo: number; engines: string[] }[] };
export type VehicleValue = { makeId: string; modelId: string; year: number; engine?: string; label?: string };

export function VehiclePicker({
  makes,
  value,
  onChange,
  dark,
  className,
  withEngine = true,
}: {
  makes: MakeOption[];
  value: Partial<VehicleValue>;
  onChange: (v: Partial<VehicleValue>) => void;
  dark?: boolean;
  className?: string;
  withEngine?: boolean;
}) {
  const make = makes.find((m) => m.id === value.makeId);
  const model = make?.models.find((m) => m.id === value.modelId);
  const years = useMemo(() => (model ? Array.from({ length: model.yearTo - model.yearFrom + 1 }, (_, i) => model.yearTo - i) : []), [model]);
  const cls = dark ? "border-white/15 bg-white/10 text-white [&>option]:text-navy-950" : "";

  const label = (mk?: MakeOption, mo?: MakeOption["models"][number], y?: number) => (mk && mo && y ? `${mk.name} ${mo.name} ${y}` : undefined);

  return (
    <div className={cn("grid gap-3", withEngine ? "sm:grid-cols-4" : "sm:grid-cols-3", className)}>
      <Select aria-label="الشركة المصنعة" className={cls} value={value.makeId ?? ""} onChange={(e) => onChange({ makeId: e.target.value || undefined, modelId: undefined, year: undefined, engine: undefined })}>
        <option value="">الشركة المصنعة</option>
        {makes.map((m) => (
          <option key={m.id} value={m.id}>{m.name}</option>
        ))}
      </Select>
      <Select aria-label="الموديل" className={cls} disabled={!make} value={value.modelId ?? ""} onChange={(e) => onChange({ ...value, modelId: e.target.value || undefined, year: undefined, engine: undefined })}>
        <option value="">الموديل</option>
        {make?.models.map((m) => (
          <option key={m.id} value={m.id}>{m.name}</option>
        ))}
      </Select>
      <Select
        aria-label="سنة الصنع"
        className={cls}
        disabled={!model}
        value={value.year ?? ""}
        onChange={(e) => {
          const y = e.target.value ? Number(e.target.value) : undefined;
          onChange({ ...value, year: y, label: label(make, model, y) });
        }}
      >
        <option value="">سنة الصنع</option>
        {years.map((y) => (
          <option key={y} value={y}>{y}</option>
        ))}
      </Select>
      {withEngine && (
        <Select aria-label="المحرك" className={cls} disabled={!model} value={value.engine ?? ""} onChange={(e) => onChange({ ...value, engine: e.target.value || undefined })}>
          <option value="">المحرك (اختياري)</option>
          {model?.engines.map((en) => (
            <option key={en} value={en}>{en}</option>
          ))}
        </Select>
      )}
    </div>
  );
}
