"use client";

import { memo, useMemo } from "react";
import { infernoCss, TEMP_DISPLAY_MAX, TEMP_DISPLAY_MIN } from "@/lib/colormap";

/** Colorbar legend for the temperature field. */
function LegendImpl() {
  const gradient = useMemo(() => {
    const stops: string[] = [];
    for (let i = 0; i <= 10; i++) stops.push(infernoCss(i / 10));
    return `linear-gradient(to right, ${stops.join(", ")})`;
  }, []);

  const ticks = [TEMP_DISPLAY_MIN, 24, 32, 40, TEMP_DISPLAY_MAX];

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-[11px] uppercase tracking-wide text-slate-400">
        <span>Air temperature</span>
        <span className="font-mono">degC</span>
      </div>
      <div
        className="h-3 w-full rounded"
        style={{ background: gradient }}
        aria-hidden
      />
      <div className="flex justify-between font-mono text-[10px] text-slate-400">
        {ticks.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
    </div>
  );
}

export const Legend = memo(LegendImpl);
