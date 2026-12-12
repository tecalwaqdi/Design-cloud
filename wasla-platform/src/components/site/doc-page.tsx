import type { ReactNode } from "react";
import { PartArt } from "@/components/illustrations/part-art";

export function DocPage({ title, art = "gear", children }: { title: string; art?: string; children: ReactNode }) {
  return (
    <div>
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="bg-grid absolute inset-0" />
        <div className="relative mx-auto flex max-w-4xl items-center justify-between px-6 py-12">
          <h1 className="text-3xl font-extrabold md:text-4xl">{title}</h1>
          <PartArt name={art} float className="hidden size-32 md:block" />
        </div>
      </section>
      <article className="mx-auto max-w-4xl px-6 py-10 leading-8 text-navy-700 [&_h2]:mb-2 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:text-navy-950 [&_li]:mr-5 [&_li]:list-disc">
        {children}
      </article>
    </div>
  );
}
