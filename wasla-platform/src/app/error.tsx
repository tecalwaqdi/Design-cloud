"use client";
import { PartArt } from "@/components/illustrations/part-art";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="grid min-h-[70vh] place-items-center px-6 text-center">
      <div>
        <PartArt name="engine-mount" className="mx-auto size-40" />
        <h1 className="mt-4 text-2xl font-extrabold text-navy-950">حدث خطأ غير متوقع</h1>
        <p className="mt-2 text-navy-500">حاول مرة أخرى بعد لحظات</p>
        <button onClick={reset} className="mt-6 rounded-2xl bg-navy-900 px-6 py-3 font-bold text-white">إعادة المحاولة</button>
      </div>
    </div>
  );
}
