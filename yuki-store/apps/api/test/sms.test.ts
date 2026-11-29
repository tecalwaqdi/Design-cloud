import { env as testEnv } from "cloudflare:test";
import { afterEach, describe, expect, it } from "vitest";
import type { Env } from "../src/env";
import { __setSmsFetch } from "../src/lib/sms";
import { client, setupOwner } from "./helpers";
const env = testEnv as unknown as Env;

type Call = { url: string; init: RequestInit };
function mock(reply: (url: string) => Response) {
  const calls: Call[] = [];
  __setSmsFetch((async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    calls.push({ url, init: init! });
    return reply(url);
  }) as typeof fetch);
  return calls;
}
afterEach(() => __setSmsFetch((...a) => fetch(...a)));

describe("SMS OTP providers", () => {
  it("stores the key encrypted, sends a test, and delivers the OTP by SMS (Msegat)", async () => {
    const { c: a } = await setupOwner();
    expect((await a.put("/v1/admin/sms", { enabled: true, provider: "msegat", sender: "YUKI", username: "yuki", template: "رمزك {code}" })).status).toBe(422); // no key
    expect((await a.put("/v1/admin/sms", { enabled: false, provider: "msegat", sender: "YUKI", username: "yuki", template: "بدون رمز" })).status).toBe(422); // no {code}
    expect((await a.put("/v1/admin/sms", { enabled: true, provider: "msegat", sender: "YUKI", username: "yuki", apiKey: "secret-key-123456", template: "رمز {store}: {code}" })).status).toBe(200);

    const pub = (await a.get("/v1/admin/sms")).json;
    expect(pub).toMatchObject({ enabled: true, provider: "msegat", keyConfigured: true, active: true, keyPreview: "secr…3456" });
    expect(JSON.stringify(pub)).not.toContain("secret-key-123456");
    const raw = await env.DB.prepare("SELECT value FROM settings WHERE key='sms'").first<{ value: string }>();
    expect(raw!.value).not.toContain("secret-key-123456");

    const calls = mock(() => Response.json({ code: "1", message: "Success" }));
    expect((await a.post("/v1/admin/sms/test", { phone: "0551112222" })).status).toBe(200);
    expect(calls[0]!.url).toBe("https://www.msegat.com/gw/sendsms.php");
    expect(JSON.parse(calls[0]!.init.body as string)).toMatchObject({ userName: "yuki", apiKey: "secret-key-123456", numbers: "966551112222", userSender: "YUKI" });

    await a.put("/v1/admin/settings/otp", { ...(await a.get("/v1/admin/settings/otp")).json.settings, preferredChannel: "sms" });
    const r = await client().post("/v1/store/auth/otp/request", { phone: "0553336666" });
    expect(r.status).toBe(200);
    const body = JSON.parse(calls.at(-1)!.init.body as string);
    expect(body.msg).toMatch(/^رمز .+: \d{6}$/);
    if (r.json.devCode) expect(body.msg).toContain(r.json.devCode);

    // Provider refusal falls through to the next provider and is logged
    mock(() => Response.json({ code: "M0002", message: "Invalid sender" }));
    const t = await a.post("/v1/admin/sms/test", { phone: "0551112222" });
    expect(t.status).toBe(502);
    expect(t.json.error.message).toContain("Invalid sender");
  });

  it("speaks each provider's API (Taqnyat bearer JSON, Unifonic form)", async () => {
    const { c: a } = await setupOwner();
    await a.put("/v1/admin/sms", { enabled: true, provider: "unifonic", sender: "YUKI", apiKey: "AppSidValue99", template: "{code}" });
    let calls = mock(() => Response.json({ success: true, data: { MessageID: 42 } }));
    expect((await a.post("/v1/admin/sms/test", { phone: "0551112222" })).status).toBe(200);
    expect(calls[0]!.url).toBe("https://el.cloud.unifonic.com/rest/SMS/messages");
    const f = new URLSearchParams(calls[0]!.init.body as string);
    expect([f.get("AppSid"), f.get("SenderID"), f.get("Recipient")]).toEqual(["AppSidValue99", "YUKI", "966551112222"]);

    // switching provider without a new key drops the old one
    await a.put("/v1/admin/sms", { enabled: false, provider: "taqnyat", sender: "YUKI", template: "{code}" });
    expect((await a.get("/v1/admin/sms")).json.keyConfigured).toBe(false);
    await a.put("/v1/admin/sms", { enabled: true, provider: "taqnyat", sender: "YUKI", apiKey: "tq-token-abcdef", template: "{code}" });
    calls = mock(() => Response.json({ messageId: 7 }, { status: 201 }));
    expect((await a.post("/v1/admin/sms/test", { phone: "0551112222" })).status).toBe(200);
    expect(calls[0]!.url).toBe("https://api.taqnyat.sa/v1/messages");
    expect((calls[0]!.init.headers as Record<string, string>).authorization).toBe("Bearer tq-token-abcdef");

    await a.put("/v1/admin/sms", { enabled: true, provider: "oursms", sender: "YUKI", apiKey: "our-token-123456", template: "{code}" });
    calls = mock(() => Response.json({ jobId: "j1", accepted: 1, rejected: [] }));
    expect((await a.post("/v1/admin/sms/test", { phone: "0551112222" })).status).toBe(200);
    expect(calls[0]!.url).toBe("https://api.oursms.com/msgs/sms");
    expect((calls[0]!.init.headers as Record<string, string>).authorization).toBe("Bearer our-token-123456");
    expect(JSON.parse(calls[0]!.init.body as string)).toMatchObject({ src: "YUKI", dests: ["966551112222"] });
    mock(() => Response.json({ title: "Unauthorized" }, { status: 401 }));
    expect((await a.post("/v1/admin/sms/test", { phone: "0551112222" })).json.error.message).toContain("Unauthorized");
  });
});
