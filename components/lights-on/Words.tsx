"use client";

/**
 * Lights On — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import React from "react";

/**
 * Words that rise a line at a time, wherever the lines happen to break.
 * Use it inside `intro` and `closing`. Screen readers get the sentence whole.
 */
export function LightsOnLines({ children, after = 0 }: {
  children: string;
  /** Lines to wait for first, when something above it is rising too. */
  after?: number;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el?.parentElement) return;
    const count = () => {
      let line = after - 1;
      let place = 0;
      let last = -1e9;
      // Read every place first, then write, so the page is laid out once.
      const tops = [...el.children].map((word) => (word as HTMLElement).offsetTop);
      tops.forEach((top, i) => {
        if (top > last + 2) {
          line++;
          place = 0;
        }
        last = top;
        const word = el.children[i] as HTMLElement;
        word.style.setProperty("--n", `${line}`);
        word.style.setProperty("--w", `${place++}`);
      });
    };
    const ro = new ResizeObserver(count);
    ro.observe(el.parentElement);
    return () => ro.disconnect();
  }, [children, after]);
  return (
    <>
      <span className="lo-said">{children}</span>
      <span ref={ref} aria-hidden="true">
        {children.split(" ").map((word, i) => (
          <React.Fragment key={i}>
            {i > 0 && " "}
            <span className="lo-word"><span>{word}</span></span>
          </React.Fragment>
        ))}
      </span>
    </>
  );
}
