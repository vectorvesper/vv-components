/**
 * Live Wire — Vector Vesper
 * https://vectorvesper.dev/components
 *
 * Copyright (c) 2026 Vector Vesper
 * Released under the MIT License. This notice must be retained in copies and
 * substantial portions of the file. https://vectorvesper.dev/license
 */
import React from "react";

/** A sentence in pieces, so each can move. Screen readers are given it whole. */
export function Split({ children, small }: { children: string; small?: boolean }) {
  return (
    <>
      <span className="lw-whole">{children}</span>
      <span aria-hidden="true">
        {children.split(" ").map((word, i) => (
          <React.Fragment key={i}>
            {i > 0 && " "}
            <span className={small ? "lw-piece" : "lw-piece lw-mask"}>
              <span data-piece={small ? "small" : "big"} style={{ opacity: 0 }}>
                {word}
              </span>
            </span>
          </React.Fragment>
        ))}
      </span>
    </>
  );
}

interface Piece {
  el: HTMLElement;
  small: boolean;
  /** Seconds after the first piece. */
  wait: number;
  /** 1 is under its line, 0 in place, -1 over the top. */
  at: number;
  speed: number;
  goal: number;
  due: number;
}

export function pieces(root: HTMLElement | null): Piece[] {
  const found = root ? Array.from(root.querySelectorAll<HTMLElement>("[data-piece]")) : [];
  return found.map((el) => ({ el, small: el.dataset.piece === "small", wait: 0, at: 1, speed: 0, goal: 1, due: 0 }));
}

/** Big words follow each other; small ones come a line at a time, just after. */
function space(all: Piece[]) {
  let big = 0;
  let line = -1;
  let top = -Infinity;
  for (const piece of all) {
    if (!piece.small) {
      piece.wait = big++ * 0.045;
      continue;
    }
    const y = piece.el.parentElement?.offsetTop ?? 0;
    if (y > top + 4) {
      line++;
      top = y;
    }
    piece.wait = Math.max(0, big - 1) * 0.045 + 0.1 + line * 0.08;
  }
}

/**
 * Words are set off by where the page is, then play on their own clock: in fast
 * with a long settle, out from a slow start and gone before they slow down.
 * Each piece is a spring, so turning back half way through never jumps.
 */
export function speak(all: Piece[], goal: number, step: number) {
  if (all.length && all[0].goal !== goal && goal === 0) space(all);
  for (const w of all) {
    const hidden = Math.abs(w.at) >= 1;
    if (w.goal !== goal) {
      // While it is out of sight it can change sides.
      if (hidden && goal !== 0) w.at = goal;
      w.goal = goal;
      w.due = goal === 0 ? Math.max(0.001, w.wait) : w.wait * 0.4;
    }
    if (w.at === w.goal && w.speed === 0) continue;
    if (w.due > 0) {
      w.due -= step;
      if (w.due > 0) continue;
      if (w.goal === 0) w.speed -= w.at * 3.3;
    }
    const k = w.goal === 0 ? 4.8 : 4.6;
    // Leaving, it aims well past the edge, so it is still at speed when it goes out of sight.
    const target = w.goal * 2.4;
    const gap = w.at - target;
    const push = (w.speed + k * gap) * step;
    const decay = Math.exp(-k * step);
    w.speed = (w.speed - k * push) * decay;
    w.at = target + (gap + push) * decay;
    const done = w.goal === 0 ? Math.abs(w.at) < 0.001 && Math.abs(w.speed) < 0.01 : w.at * w.goal >= 1;
    if (done) {
      w.at = w.goal;
      w.speed = 0;
    }
    const far = Math.abs(w.at);
    const seen = far >= 1 ? 0 : w.small ? Math.min(1, (1 - far) / 0.5) : 1;
    w.el.style.opacity = seen.toFixed(3);
    w.el.style.transform = `translate3d(0, ${(w.at * (w.small ? 0.9 : 1.2)).toFixed(3)}em, 0)`;
  }
}
