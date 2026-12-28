/**
 * Made with Pixel Shader — Vector Vesper Free
 * https://vectorvesper.dev/pixel-shader/studio
 *
 * Copyright (c) 2026 Vector Vesper. All rights reserved.
 * Free to use in your own projects, including client work, under the
 * Vector Vesper Pixel Shader terms. Redistribution or resale of this source,
 * in whole or in part, is not permitted. https://vectorvesper.dev/license
 */
"use client";

import type { ReactNode } from "react";
import { PixelPattern } from "./PixelPattern";
import { cobaltBars } from "./patterns/cobalt-bars";

/** The pattern as a full-width hero. What you put inside sits on top of it. */
export function CobaltBarsHero({ children, colors = cobaltBars.look.colors, paused = false, poster, posterPhone }: {
  children?: ReactNode;
  colors?: typeof cobaltBars.look.colors;
  paused?: boolean;
  /** A still picture of the pattern, shown until it draws. */
  poster?: string;
  /** The same for screens up to 640px wide. */
  posterPhone?: string;
}) {
  return (
    <PixelPattern
      pattern={cobaltBars}
      colors={colors}
      paused={paused}
      poster={poster}
      posterPhone={posterPhone}
      style={{ height: "100%" }}
    >
      {children}
    </PixelPattern>
  );
}
