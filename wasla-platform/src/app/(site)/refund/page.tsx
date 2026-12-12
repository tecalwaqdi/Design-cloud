import type { Metadata } from "next";
import { DocPage } from "@/components/site/doc-page";

export const metadata: Metadata = { title: "سياسة الاسترداد" };

const rows = [
  ["المورد اعتذر بعد الكشف أو لم يرد", "استرداد كامل"],
  ["المورد غيّر السعر أو القطعة بشكل جوهري عن العرض", "استرداد كامل بعد التحقق"],
  ["دفع مكرر أو خطأ تقني", "استرداد آلي"],
  ["العميل غيّر رأيه بعد التواصل", "لا استرداد لأن الخدمة قُدمت"],
];

export default function RefundPage() {
  return (
    <DocPage title="سياسة الاسترداد" art="oil-can">
      <div className="overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-soft">
        <table className="w-full text-sm">
          <thead className="bg-navy-900 text-white">
            <tr><th className="p-4 text-right">الحالة</th><th className="p-4 text-right">الإجراء</th></tr>
          </thead>
          <tbody>
            {rows.map(([a, b]) => (
              <tr key={a} className="border-t border-navy-100"><td className="p-4">{a}</td><td className="p-4 font-semibold text-navy-900">{b}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </DocPage>
  );
}
