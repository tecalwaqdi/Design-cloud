/** تطبيع النص العربي للبحث: يوحد الهمزات والتاء المربوطة والياء ويزيل التشكيل */
export function normalizeArabic(input: string) {
  return input
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokens(input: string) {
  return normalizeArabic(input)
    .split(" ")
    .filter(Boolean)
    .map((t) => (t.length > 3 && t.startsWith("ال") ? t.slice(2) : t));
}
