import { readFile, stat } from "fs/promises";
import path from "path";
import { UPLOAD_ROOT } from "@/server/storage";

const MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await params;
  if (!parts.every((p) => /^[a-z0-9._-]+$/i.test(p) && !p.startsWith("."))) return new Response("Not found", { status: 404 });
  const file = path.resolve(UPLOAD_ROOT, ...parts);
  if (!file.startsWith(UPLOAD_ROOT + path.sep)) return new Response("Not found", { status: 404 });
  const ext = file.split(".").pop()?.toLowerCase() ?? "";
  if (!MIME[ext]) return new Response("Not found", { status: 404 });
  try {
    await stat(file);
    const data = await readFile(file);
    return new Response(new Uint8Array(data), {
      headers: { "Content-Type": MIME[ext], "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
