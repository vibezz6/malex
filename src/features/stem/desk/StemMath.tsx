"use client";

import type { ReactNode } from "react";
import katex from "katex";
import { splitMath } from "@/features/stem/desk/mathText";

const TRAILING_PUNCT_RE = /^[.,?!:;)\]]+/;
const MAX_NOWRAP_INLINE_LATEX = 24;

export function MathText({
  text,
  className,
  clip = true,
}: {
  text: string;
  className?: string;
  /** Display math in the map inspector must not crop ascenders. */
  clip?: boolean;
}) {
  const parts = splitMath(text);
  const nodes: ReactNode[] = [];
  let consumedPrefix = 0;

  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i]!;
    if (part.kind === "text") {
      const value = consumedPrefix > 0 ? part.value.slice(consumedPrefix) : part.value;
      consumedPrefix = 0;
      if (value.length > 0) {
        nodes.push(<span key={i}>{value}</span>);
      }
      continue;
    }

    consumedPrefix = 0;
    let trailingPunct = "";
    const next = parts[i + 1];
    if (!part.display && next && next.kind === "text") {
      const match = TRAILING_PUNCT_RE.exec(next.value);
      if (match) {
        trailingPunct = match[0];
        consumedPrefix = trailingPunct.length;
      }
    }

    const keepNoWrap =
      !part.display &&
      part.latex.length <= MAX_NOWRAP_INLINE_LATEX &&
      !part.latex.includes("\\\\") &&
      !part.latex.includes("\\quad");

    try {
      const html = katex.renderToString(part.latex, {
        throwOnError: false,
        displayMode: part.display,
        trust: false,
        maxSize: 20,
        maxExpand: 200,
      });

      if (part.display) {
        nodes.push(
          <span
            key={i}
            className={
              clip
                ? "block my-2 max-w-full overflow-x-auto overflow-y-hidden"
                : "block max-w-full overflow-visible py-1 [&_.katex-display]:my-0 [&_.katex-display]:overflow-visible"
            }
            dangerouslySetInnerHTML={{ __html: html }}
          />,
        );
      } else if (keepNoWrap) {
        nodes.push(
          <span key={i} className="inline whitespace-nowrap">
            <span className="inline" dangerouslySetInnerHTML={{ __html: html }} />
            {trailingPunct ? <span>{trailingPunct}</span> : null}
          </span>,
        );
      } else if (trailingPunct) {
        nodes.push(
          <span key={i} className="inline">
            <span className="inline" dangerouslySetInnerHTML={{ __html: html }} />
            <span className="whitespace-nowrap">{trailingPunct}</span>
          </span>,
        );
      } else {
        nodes.push(
          <span key={i} className="inline" dangerouslySetInnerHTML={{ __html: html }} />,
        );
      }
    } catch {
      nodes.push(
        <span key={i}>
          {part.display ? `$$${part.latex}$$` : `$${part.latex}$`}
          {trailingPunct}
        </span>,
      );
    }
  }

  return <span className={className}>{nodes}</span>;
}
