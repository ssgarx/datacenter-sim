"use client";

import { memo } from "react";
import type { AshraeClass, DerivedMetrics } from "@/lib/derive";
import { THRESHOLDS } from "@/lib/simulation/scenario";

interface SafetyPanelProps {
  metrics: DerivedMetrics;
}

const ENVELOPE_MIN = 18;
const ENVELOPE_MAX = 40;

const CLASS_STYLES: Record<
  AshraeClass,
  { text: string; bg: string; border: string }
> = {
  A1: {
    text: "text-emerald-300",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/30",
  },
  A2: {
    text: "text-yellow-300",
    bg: "bg-yellow-500/10",
    border: "border-yellow-500/30",
  },
  A3: {
    text: "text-orange-300",
    bg: "bg-orange-500/10",
    border: "border-orange-500/30",
  },
  A4: {
    text: "text-red-300",
    bg: "bg-red-500/10",
    border: "border-red-500/40",
  },
  "out-of-range": {
    text: "text-red-300",
    bg: "bg-red-500/10",
    border: "border-red-500/40",
  },
};

function envelopePct(tempC: number): number {
  return Math.max(
    0,
    Math.min(
      100,
      ((tempC - ENVELOPE_MIN) / (ENVELOPE_MAX - ENVELOPE_MIN)) * 100,
    ),
  );
}

const RECOMMENDED_PCT = envelopePct(THRESHOLDS.recommendedMaxC);
const ALLOWABLE_PCT = envelopePct(THRESHOLDS.allowableMaxC);

function SafetyPanelImpl({ metrics }: SafetyPanelProps) {
  const { safety } = metrics;
  const cls = CLASS_STYLES[safety.ashraeClass];
  const markerPct = envelopePct(metrics.maxInletC);
  const marginTone =
    safety.marginC <= 0
      ? "text-red-400"
      : safety.marginC <= 3
        ? "text-orange-400"
        : "text-emerald-300";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="panel-title">Safety &middot; ASHRAE TC 9.9</h2>
        <span
          className={`rounded-md border px-2 py-0.5 font-mono text-xs font-semibold ${cls.border} ${cls.bg} ${cls.text}`}
        >
          {safety.ashraeClass === "out-of-range"
            ? "OUT OF RANGE"
            : `Class ${safety.ashraeClass}`}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="stat-tile">
          <div className="stat-label">Compliance</div>
          <div
            className={`mt-1 text-sm font-semibold ${
              safety.compliant ? "text-emerald-300" : "text-red-300"
            }`}
          >
            {safety.compliant ? "Within allowable" : "Breach"}
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Margin to critical</div>
          <div
            className={`mt-1 font-mono text-sm font-semibold tabular-nums ${marginTone}`}
          >
            {safety.marginC.toFixed(1)}&deg;C
          </div>
        </div>
      </div>

      <div>
        <div className="relative">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full">
            <div
              className="bg-emerald-500/40"
              style={{ width: `${RECOMMENDED_PCT}%` }}
            />
            <div
              className="bg-yellow-500/40"
              style={{ width: `${ALLOWABLE_PCT - RECOMMENDED_PCT}%` }}
            />
            <div className="flex-1 bg-red-500/40" />
          </div>
          <div
            className="absolute top-1/2 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-100"
            style={{ left: `${markerPct}%` }}
            aria-hidden
          />
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-500">
          <span>{THRESHOLDS.recommendedMaxC}&deg;C rec.</span>
          <span>{THRESHOLDS.allowableMaxC}&deg;C allow.</span>
          <span>{THRESHOLDS.criticalC}&deg;C crit.</span>
        </div>
      </div>
    </div>
  );
}

export const SafetyPanel = memo(SafetyPanelImpl);
