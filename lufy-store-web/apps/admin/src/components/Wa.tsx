/** wa.me wants digits with the country code: +9665… / 05… → 9665… */
export const waNumber = (phone: string) => {
  const d = (phone || "").replace(/\D/g, "");
  return d.startsWith("05") ? `966${d.slice(1)}` : d.startsWith("5") && d.length === 9 ? `966${d}` : d;
};

/** Masked numbers (no PII permission) can't be messaged. */
export const canWa = (phone?: string | null) => !!phone && !/[•*]/.test(phone) && waNumber(phone).length >= 10;

export const waLink = (phone: string, text?: string) => `https://wa.me/${waNumber(phone)}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

/** Small green WhatsApp chip that opens a chat with the customer. */
export function WaButton({ phone, text, label = "واتساب" }: { phone?: string | null; text?: string; label?: string }) {
  if (!canWa(phone)) return null;
  return (
    <a href={waLink(phone!, text)} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700 hover:bg-green-100" title="مراسلة العميل على واتساب">
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3Z"/></svg>
      {label}
    </a>
  );
}

/** Customer name, or a button to set it (fixes "عميل 127" on their reviews too). */
export function CustomerName({ id, name, onSaved, editable }: { id?: string | null; name?: string | null; onSaved?: () => void; editable: boolean }) {
  if (name?.trim()) return <span>{name}</span>;
  if (!id || !editable) return <span className="text-slate-400">بدون اسم</span>;
  return (
    <button type="button" className="text-xs text-brand-600 underline" onClick={async (e) => {
      e.stopPropagation();
      const n = prompt("اسم العميل")?.trim();
      if (!n) return;
      const { api } = await import("../api");
      await api(`/customers/${id}`, { method: "PATCH", body: { name: n } });
      onSaved?.();
    }}>+ أضف اسم العميل</button>
  );
}
