import { generateToken04 } from "./token.js";
import pages from "./pages/index.js";

const ROOM_ID = "laqta-test";
const TOKEN_TTL = 2 * 60 * 60;

const json = (body, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/session") {
      const page = Object.hasOwn(pages, url.pathname) && pages[url.pathname];
      if (!page) return new Response("Not found", { status: 404 });
      return new Response(page.body, {
        headers: {
          "content-type": page.type,
          "cache-control": url.pathname.startsWith("/vendor/") ? "public, max-age=86400" : "no-cache",
          "x-content-type-options": "nosniff",
        },
      });
    }

    const { ZEGO_APP_ID, ZEGO_SERVER_URL, ZEGO_SERVER_SECRET, ACCESS_CODE } = env;
    if (!ZEGO_APP_ID || !ZEGO_SERVER_URL || !ZEGO_SERVER_SECRET || !ACCESS_CODE)
      return json({ error: "not_configured" }, 503);
    // The access code keeps strangers from spending the trial minutes.
    if (url.searchParams.get("k") !== ACCESS_CODE) return json({ error: "bad_link" }, 403);

    const userId = url.searchParams.get("user") || "";
    if (!/^[a-z0-9]{8,32}$/.test(userId)) return json({ error: "bad_user" }, 400);

    const appId = Number(ZEGO_APP_ID);
    return json({
      appId,
      server: ZEGO_SERVER_URL,
      roomId: ROOM_ID,
      country: request.cf?.country || "",
      token: await generateToken04(appId, userId, ZEGO_SERVER_SECRET, TOKEN_TTL),
    });
  },
};
