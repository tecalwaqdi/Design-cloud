import "server-only";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomBytes } from "crypto";

export const UPLOAD_ROOT = path.resolve(process.env.UPLOAD_DIR ?? path.join(process.cwd(), "storage", "uploads"));

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX = 5 * 1024 * 1024;

function sniff(buf: Buffer): string | null {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "image/webp";
  return null;
}

/** يحفظ صورة مرفوعة بعد التحقق من نوعها الحقيقي وحجمها، ويعيد رابطها */
export async function saveImage(file: File, folder: "requests" | "parts" | "evidence"): Promise<string> {
  if (file.size === 0) throw new Error("الملف فارغ");
  if (file.size > MAX) throw new Error("حجم الصورة يتجاوز 5 ميجابايت");
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf);
  if (!type || !TYPES[type]) throw new Error("صيغة الصورة غير مدعومة (JPG, PNG, WEBP)");
  const dir = path.join(UPLOAD_ROOT, folder);
  await mkdir(dir, { recursive: true });
  const name = `${Date.now().toString(36)}-${randomBytes(8).toString("hex")}.${TYPES[type]}`;
  await writeFile(path.join(dir, name), buf);
  return `/api/files/${folder}/${name}`;
}
