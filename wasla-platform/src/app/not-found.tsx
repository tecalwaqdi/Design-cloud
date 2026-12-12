import Link from "next/link";
import { PartArt } from "@/components/illustrations/part-art";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-surface px-6 text-center">
      <div>
        <PartArt name="wheel" float className="mx-auto size-48" />
        <h1 className="mt-4 text-6xl font-extrabold text-navy-950">404</h1>
        <p className="mt-2 text-navy-500">الصفحة غير موجودة</p>
        <Link href="/" className="mt-6 inline-block rounded-2xl bg-navy-900 px-6 py-3 font-bold text-white">الرئيسية</Link>
      </div>
    </div>
  );
}
