"use client";

import { memo } from "react";
import type { RackMetric } from "@/lib/derive";
import { LEVEL_STYLES } from "@/lib/levelStyles";
import { TEMP_DISPLAY_MAX, TEMP_DISPLAY_MIN } from "@/lib/colormap";

interface RackListProps {
  racks: RackMetric[];
}

function RackRow({ rack }: { rack: RackMetric }) {
  const s = LEVEL_STYLES[rack.level];
  const pct = Math.max(
    0,
    Math.min(
      100,
      ((rack.intakeC - TEMP_DISPLAY_MIN) /
        (TEMP_DISPLAY_MAX - TEMP_DISPLAY_MIN)) *
        100,
    ),
  );
  return (
    <div className={`rounded-md border p-2.5 ${s.border} ${s.bg}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${s.dot}`} />
          <span className="font-medium text-slate-200">{rack.label}</span>
          <span className="font-mono text-[11px] text-slate-500">
            {rack.id}
          </span>
        </div>
        <span
          className={`font-mono text-sm font-semibold tabular-nums ${s.text}`}
        >
          {rack.intakeC.toFixed(1)}&deg;C
        </span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full ${s.dot}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-500">
        <span>
          {rack.loadKw.toFixed(1)} kW / {rack.ratedKw} kW
        </span>
        <span>{Math.round(rack.load * 100)}% load</span>
      </div>
    </div>
  );
}

function RackListImpl({ racks }: RackListProps) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="panel-title">Rack intake temperatures</h2>
      <div className="flex flex-col gap-2">
        {racks.map((r) => (
          <RackRow key={r.id} rack={r} />
        ))}
      </div>
    </div>
  );
}

export const RackList = memo(RackListImpl);
