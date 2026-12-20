import { describe, expect, it } from "vitest";
import { client, loginStaff, setupOwner } from "./helpers";

describe("staff passwords", () => {
  it("lets a user change their own password and lets the owner set a staff member's", async () => {
    const { c: owner } = await setupOwner();
    const roleId = (await owner.post("/v1/admin/roles", { name: "دعم", permissions: ["orders.view"] })).json.id;
    const made = (await owner.post("/v1/admin/staff", { name: "موظف", email: "s1@lufy.test", roleId })).json;
    const staff = await loginStaff("s1@lufy.test", made.tempPassword);

    // Own change: wrong current, weak new, then success
    expect((await staff.post("/v1/admin/auth/change-password", { current: "nope", next: "NewPass12345" })).status).toBe(401);
    expect((await staff.post("/v1/admin/auth/change-password", { current: made.tempPassword, next: "short1" })).status).toBe(422);
    expect((await staff.post("/v1/admin/auth/change-password", { current: made.tempPassword, next: "NewPass12345" })).status).toBe(200);
    expect((await staff.get("/v1/admin/auth/me")).status).toBe(200); // this device stays signed in
    expect((await client().post("/v1/admin/auth/login", { email: "s1@lufy.test", password: made.tempPassword })).status).toBe(401);

    // Owner sets a new password → staff sessions are revoked; the old one stops working
    const id = made.id ?? (await owner.get("/v1/admin/staff")).json.find((s: any) => s.email === "s1@lufy.test").id;
    expect((await owner.patch(`/v1/admin/staff/${id}`, { password: "weak" })).status).toBe(422);
    expect((await owner.patch(`/v1/admin/staff/${id}`, { password: "Reset987654a" })).status).toBe(200);
    expect((await staff.get("/v1/admin/auth/me")).status).toBe(401);
    expect((await client().post("/v1/admin/auth/login", { email: "s1@lufy.test", password: "NewPass12345" })).status).toBe(401);
    const ok = await client().post("/v1/admin/auth/login", { email: "s1@lufy.test", password: "Reset987654a" });
    expect(ok.status).toBe(200);

    // Nobody resets their own password without the current one
    const me = (await owner.get("/v1/admin/auth/me")).json;
    expect((await owner.patch(`/v1/admin/staff/${me.id}`, { password: "Another12345" })).status).toBe(422);
  });
});
