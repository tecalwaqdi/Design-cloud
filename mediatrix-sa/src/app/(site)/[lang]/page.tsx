import { SaHome } from "@/components/sa/Home";
import { getContent } from "@/lib/store";
import { sa } from "@/lib/sa";
import type { Lang } from "@/lib/types";

export default async function Home({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const c = await getContent();
  return <SaHome lang={lang} email={c.contact.email || sa.contact.email} />;
}
