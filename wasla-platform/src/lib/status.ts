export type Tone = "green" | "amber" | "red" | "blue" | "gray" | "navy";

export const requestStatus: Record<string, { label: string; tone: Tone }> = {
  OPEN: { label: "بانتظار العروض", tone: "blue" },
  HAS_OFFERS: { label: "وصلت عروض", tone: "amber" },
  OFFER_SELECTED: { label: "بانتظار الدفع", tone: "amber" },
  REVEALED: { label: "تم فتح العرض", tone: "blue" },
  COMPLETED: { label: "مكتمل", tone: "green" },
  NOT_SOLD: { label: "لم يتم البيع", tone: "gray" },
  DISPUTED: { label: "نزاع مفتوح", tone: "red" },
  EXPIRED: { label: "منتهي", tone: "gray" },
  CANCELLED: { label: "ملغي", tone: "gray" },
};

export const offerStatus: Record<string, { label: string; tone: Tone }> = {
  SUBMITTED: { label: "مقدّم", tone: "blue" },
  SELECTED: { label: "مختار — بانتظار الدفع", tone: "amber" },
  WON: { label: "فائز", tone: "green" },
  LOST: { label: "لم يُختر", tone: "gray" },
  EXPIRED: { label: "منتهي", tone: "gray" },
  WITHDRAWN: { label: "مسحوب", tone: "gray" },
};

export const routingStatus: Record<string, { label: string; tone: Tone }> = {
  NOTIFIED: { label: "بانتظار عرضك", tone: "amber" },
  VIEWED: { label: "تمت المشاهدة", tone: "blue" },
  OFFERED: { label: "عرض مقدّم", tone: "green" },
  DECLINED: { label: "غير متوفر", tone: "gray" },
  EXPIRED: { label: "انتهت المهلة", tone: "gray" },
};

export const paymentStatus: Record<string, { label: string; tone: Tone }> = {
  PENDING: { label: "بانتظار الدفع", tone: "amber" },
  PAID: { label: "مدفوع", tone: "green" },
  FAILED: { label: "فشل", tone: "red" },
  REFUNDED: { label: "مسترد", tone: "blue" },
  EXPIRED: { label: "منتهي", tone: "gray" },
};

export const commissionStatus: Record<string, { label: string; tone: Tone }> = {
  ACCRUED: { label: "مستحقة مبدئيًا", tone: "amber" },
  CONFIRMED: { label: "مؤكدة", tone: "red" },
  CANCELLED: { label: "ملغاة", tone: "gray" },
  PAID: { label: "مسددة", tone: "green" },
};

export const supplierStatus: Record<string, { label: string; tone: Tone }> = {
  ACTIVE: { label: "نشط", tone: "green" },
  SUSPENDED: { label: "موقوف", tone: "red" },
  INACTIVE: { label: "غير مفعّل", tone: "gray" },
};

export const disputeStatus: Record<string, { label: string; tone: Tone }> = {
  OPEN: { label: "مفتوح", tone: "red" },
  RESOLVED_SOLD: { label: "حُسم: تم البيع", tone: "green" },
  RESOLVED_NOT_SOLD: { label: "حُسم: لم يتم البيع", tone: "gray" },
};

export const conditionLabel: Record<string, string> = {
  ORIGINAL: "أصلي",
  AFTERMARKET: "تجاري",
  USED: "مستعمل",
};

export const adminRoleLabel: Record<string, string> = {
  SUPER_ADMIN: "مدير النظام",
  OPERATIONS: "مشرف العمليات",
  FINANCE: "المالية",
  SUPPORT: "خدمة العملاء",
  CONTENT: "محرر المحتوى",
  ANALYST: "محلل",
};

export const paymentPurposeLabel: Record<string, string> = {
  OPENING_FEE: "رسوم فتح عرض",
  COMMISSION_SETTLEMENT: "سداد عمولات",
};
