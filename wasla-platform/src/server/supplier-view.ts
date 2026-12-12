import "server-only";
import { loadRoutingForSupplier, routingIsOpen } from "./offers";
import { getSettings } from "./settings";
import { toNumber } from "@/lib/utils";
import type { ExistingOffer } from "@/components/supplier/offer-form";

/** يجهّز بيانات نموذج العرض للمورد (عبر الرابط الآمن أو البوابة) */
export async function offerFormData(where: { token: string } | { id: string; supplierId: string }) {
  const loaded = await loadRoutingForSupplier(where);
  if (!loaded) return null;
  const { routing, request, offer, supplier } = loaded;
  const settings = await getSettings();
  const existing: ExistingOffer = offer
    ? {
        items: offer.items.map((i) => ({
          requestItemId: i.requestItemId,
          available: i.available,
          condition: i.condition,
          quantity: i.quantity,
          unitPrice: toNumber(i.unitPrice),
          note: i.note,
        })),
        deliveryAvailable: offer.deliveryAvailable,
        deliveryFee: toNumber(offer.deliveryFee),
        deliveryDays: offer.deliveryDays,
        preparationHours: offer.preparationHours,
        warrantyMonths: offer.warrantyMonths,
        notes: offer.notes,
      }
    : null;
  const editable = routingIsOpen(routing, request.status) && (!offer || offer.status === "SUBMITTED") && supplier.status === "ACTIVE";
  return {
    routing,
    supplier,
    offer,
    props: {
      request: {
        code: request.code,
        city: request.city.name,
        car: `${request.make.name} ${request.model.name} ${request.year}${request.engine ? ` • ${request.engine}` : ""}`,
        vin: request.vin,
        notes: request.notes,
        imageUrls: request.imageUrls,
        items: request.items.map((i) => ({
          id: i.id,
          name: i.name,
          quantity: i.quantity,
          partNumber: i.partNumber,
          note: i.note,
          illustration: i.part?.illustration ?? i.part?.category.illustration ?? "gear",
        })),
      },
      existing,
      open: editable,
      vatRegistered: supplier.vatRegistered,
      defaultValidity: [6, 12, 24, 48, 72].includes(settings.timing.offerValidityHours) ? settings.timing.offerValidityHours : 48,
      alreadyDeclined: routing.status === "DECLINED",
    },
  };
}
