import { Fragment } from "react";

/** Keeps number ranges such as "2–8°م" or "2-4" together and in the right order inside Arabic text. */
export function Bidi({ text }: { text: string }) {
  const parts = text.split(/(\d+(?:[.,]\d+)?\s*[–—-]\s*\d+(?:[.,]\d+)?(?:\s*°\s*[مC]?)?)/);
  return (
    <>
      {parts.map((x, i) =>
        i % 2 ? (
          <span key={i} dir="ltr" className="inline-block whitespace-nowrap">
            {x}
          </span>
        ) : (
          <Fragment key={i}>{x}</Fragment>
        ),
      )}
    </>
  );
}
