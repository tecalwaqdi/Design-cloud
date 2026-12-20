import { describe, expect, it } from "vitest";
import { maskPhone, normalizePhone, slugify } from "@lufy/shared";
import { base32Encode, decryptField, encryptField, hashPassword, numericCode, totpCode, verifyPassword, verifyTotp } from "../src/lib/crypto";
import { normalizeAr } from "../src/routes/store/catalog";

const KEY = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";

describe("crypto", () => {
  it("TOTP matches RFC 6238 SHA-1 test vectors", async () => {
    const secret = base32Encode(new TextEncoder().encode("12345678901234567890"));
    expect(await totpCode(secret, 59_000)).toBe("287082");
    expect(await totpCode(secret, 1111111109_000)).toBe("081804");
    expect(await totpCode(secret, 2000000000_000)).toBe("279037");
    expect(await verifyTotp(secret, "287082", 59_000 + 30_000)).toBe(true); // one step drift
    expect(await verifyTotp(secret, "287082", 59_000 + 120_000)).toBe(false);
  });
  it("hashes and verifies passwords", async () => {
    const h = await hashPassword("Secret12345");
    expect(h.startsWith("pbkdf2$")).toBe(true);
    expect(await verifyPassword("Secret12345", h)).toBe(true);
    expect(await verifyPassword("Secret12346", h)).toBe(false);
  });
  it("encrypts fields with AES-GCM and detects tampering", async () => {
    const ct = await encryptField(KEY, "CODE-ABC-123");
    expect(ct).not.toContain("CODE");
    expect(await decryptField(KEY, ct)).toBe("CODE-ABC-123");
    const tampered = ct.slice(0, -4) + (ct.endsWith("AAAA") ? "BBBB" : "AAAA");
    await expect(decryptField(KEY, tampered)).rejects.toThrow();
  });
  it("generates 6-digit numeric codes", () => {
    for (let i = 0; i < 200; i++) expect(numericCode()).toMatch(/^\d{6}$/);
  });
});

describe("shared helpers", () => {
  it("normalises Saudi phone numbers", () => {
    expect(normalizePhone("0551234567")).toBe("+966551234567");
    expect(normalizePhone("551234567")).toBe("+966551234567");
    expect(normalizePhone("+966 55 123 4567")).toBe("+966551234567");
    expect(normalizePhone("00966551234567")).toBe("+966551234567");
    expect(normalizePhone("٠٥٥١٢٣٤٥٦٧")).toBe("+966551234567");
    expect(normalizePhone("+966112345678")).toBeNull(); // landline
    expect(normalizePhone("abc")).toBeNull();
    expect(normalizePhone("+971501234567")).toBe("+971501234567");
  });
  it("masks phones and slugifies Arabic", () => {
    expect(maskPhone("+966551234567")).toBe("+9665•••••567");
    expect(slugify("اشتراك هولك 12 شهر!")).toBe("اشتراك-هولك-12-شهر");
    expect(normalizeAr("أشتراك الإضافة")).toBe("اشتراك الاضافه");
  });
});
