/** يوحّد رقم الجوال السعودي إلى الصيغة الدولية 9665XXXXXXXX */
export function normalizeSaudiPhone(input: string): string | null {
  const digits = input
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/\D/g, "");
  let local = digits;
  if (local.startsWith("00966")) local = local.slice(5);
  else if (local.startsWith("966")) local = local.slice(3);
  if (local.startsWith("0")) local = local.slice(1);
  if (!/^5\d{8}$/.test(local)) return null;
  return `966${local}`;
}

export function displayPhone(intl: string) {
  return intl.startsWith("966") ? `0${intl.slice(3)}` : intl;
}
