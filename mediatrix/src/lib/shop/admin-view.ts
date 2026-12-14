import "server-only";
import { allCountries, has, inCountry, type MeView } from "../perms";
import { GATEWAY_IDS, type Gateway, type GatewayId, type ShopSettings } from "./types";

export const MASK = "••••••••";

/** What a given person is allowed to read: secrets only with payments access, countries only in scope. */
export function settingsFor(s: ShopSettings, me: MeView) {
  const gateways = Object.fromEntries(
    GATEWAY_IDS.map((id) => {
      const g = s.gateways[id];
      return [id, has(me, "payments.manage") ? { ...g, secretKey: g.secretKey ? MASK : "" } : { ...g, secretKey: g.secretKey ? MASK : "", publishableKey: "" }];
    }),
  ) as Record<GatewayId, Gateway>;
  return { ...s, gateways, countries: s.countries.filter((c) => inCountry(me, c.id)), coupons: !has(me, "coupons.manage") ? [] : allCountries(me) ? s.coupons : s.coupons.filter((c) => c.countries.length > 0 && c.countries.every((x) => inCountry(me, x))) };
}

