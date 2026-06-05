"use client";

import { memo, useCallback } from "react";
import type { DerivedMetrics, EfficiencyRating } from "@/lib/derive";
import { ALERT_STYLES } from "@/lib/levelStyles";
import { sendControl } from "@/lib/simClient";

interface EnergyPanelProps {
  metrics: DerivedMetrics;
}

const RATING_STYLES: Record<EfficiencyRating, { text: string; label: string }> =
  {
    efficient: { text: "text-emerald-300", label: "Efficient" },
    moderate: { text: "text-yellow-300", label: "Moderate" },
    poor: { text: "text-orange-300", label: "Poor" },
  };

function EnergyPanelImpl({ metrics }: EnergyPanelProps) {
  const { energy, recommendation } = metrics;
  const action = recommendation.action;

  const applyRecommendation = useCallback(() => {
    if (action) sendControl(action);
  }, [action]);

  const rating = RATING_STYLES[energy.rating];
  const rec = ALERT_STYLES[recommendation.level];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="panel-title">Energy efficiency</h2>
        <span className={`text-xs font-semibold ${rating.text}`}>
          {rating.label}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="stat-tile">
          <div className="stat-label">PUE</div>
          <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-fuchsia-300">
            {energy.pue.toFixed(2)}
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Cooling</div>
          <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-sky-300">
            {energy.coolingKw.toFixed(1)}
            <span className="ml-1 text-[11px] text-slate-500">kW</span>
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-label">Facility</div>
          <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-200">
            {energy.totalFacilityKw.toFixed(1)}
            <span className="ml-1 text-[11px] text-slate-500">kW</span>
          </div>
        </div>
      </div>

      <div
        className={`rounded-md border px-3 py-2.5 ${rec.border} ${rec.bg}`}
      >
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Recommendation
          </span>
          {typeof recommendation.estSavingsKw === "number" &&
          recommendation.estSavingsKw > 0 ? (
            <span className="font-mono text-[11px] font-semibold text-emerald-300">
              ~{recommendation.estSavingsKw.toFixed(1)} kW saved
            </span>
          ) : null}
        </div>
        <p className={`mt-1 text-xs ${rec.text}`}>{recommendation.message}</p>
        {action ? (
          <button
            type="button"
            onClick={applyRecommendation}
            className="mt-2 rounded-md bg-sky-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-sky-500"
          >
            Apply
          </button>
        ) : null}
      </div>
    </div>
  );
}

export const EnergyPanel = memo(EnergyPanelImpl);
