import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import { DocPage } from "@/components/site/doc-page";

export const metadata: Metadata = { title: "الأسئلة الشائعة" };

const faqs = [
  ["هل المنصة تبيع القطع؟", "لا، وصلة وسيط لعروض الأسعار. البيع والتسليم يتمان مباشرة بينك وبين المورد."],
  ["كم تكلفة الطلب؟", "إنشاء الطلب واستقبال العروض مجاني. تدفع فقط رسوم فتح العرض الذي تختاره لتظهر لك بيانات المورد."],
  ["لماذا لا يظهر اسم المورد قبل الدفع؟", "لتكون المقارنة عادلة على أساس السعر والشروط، ولأن رسوم الفتح مقابل خدمة الوساطة."],
  ["متى تصل العروض؟", "غالبًا خلال دقائق إلى ساعات حسب توفر القطعة. يصلك إشعار على واتساب عند وصولها."],
  ["هل القطعة مضمونة المطابقة؟", "الموديل والسنة لا يضمنان المطابقة دائمًا، لذلك ننصح بإدخال رقم الهيكل أو صورة القطعة القديمة، والتأكد مع المورد قبل الشراء."],
  ["هل يمكنني استرداد رسوم الفتح؟", "نعم في حالات: اعتذار المورد بعد الكشف أو عدم رده، تغيير السعر أو القطعة بشكل جوهري، أو خطأ تقني. التفاصيل في سياسة الاسترداد."],
  ["ما طرق الدفع؟", "مدى، فيزا، ماستركارد، وApple Pay عبر بوابة دفع مرخصة. بيانات البطاقة لا تمر على خوادمنا."],
  ["كيف أنضم كمورد؟", "إضافة الموردين تتم من فريق المنصة بعد التحقق. تواصل معنا عبر رقم الدعم."],
];

export default function HelpPage() {
  return (
    <DocPage title="الأسئلة الشائعة" art="sensor">
      <div className="space-y-3">
        {faqs.map(([q, a]) => (
          <details key={q} className="group rounded-2xl border border-navy-100 bg-white p-5 shadow-soft open:shadow-lift">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-navy-950">
              {q}
              <ChevronDown className="size-5 shrink-0 text-navy-400 transition group-open:rotate-180" />
            </summary>
            <p className="mt-3 text-navy-600">{a}</p>
          </details>
        ))}
      </div>
    </DocPage>
  );
}
