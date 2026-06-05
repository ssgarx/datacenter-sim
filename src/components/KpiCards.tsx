"use client";

import { memo } from "react";
import type { DerivedMetrics } from "@/lib/derive";

interface KpiCardsProps {
  metrics: DerivedMetrics;
}

interface Kpi {
  label: string;
  value: string;
  hint: string;
  accent: string;
}

function KpiCardsImpl({ metrics }: KpiCardsProps) {
  const kpis: Kpi[] = [
    {
      label: "Max intake",
      value: `${metrics.maxInletC.toFixed(1)}\u00b0C`,
      hint: "Hottest interior cell",
      accent: "text-orange-400",
    },
    {
      label: "Mean air",
      value: `${metrics.meanAirC.toFixed(1)}\u00b0C`,
      hint: "Volume average",
      accent: "text-sky-300",
    },
    {
      label: "Hotspot area",
      value: `${metrics.hotspotPct.toFixed(1)}%`,
      hint: "> allowable limit",
      accent: "text-yellow-300",
    },
    {
      label: "IT load",
      value: `${metrics.totalItKw.toFixed(1)} kW`,
      hint: `${metrics.activeCracs}/${metrics.totalCracs} CRAC online`,
      accent: "text-emerald-300",
    },
    {
      label: "Est. PUE",
      value: metrics.estimatedPue.toFixed(2),
      hint: `~${metrics.coolingKw.toFixed(1)} kW cooling`,
      accent: "text-fuchsia-300",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {kpis.map((k) => (
        <div key={k.label} className="stat-tile">
          <div className="stat-label">{k.label}</div>
          <div className={`stat-value ${k.accent}`}>{k.value}</div>
          <div className="mt-0.5 text-[11px] text-slate-500">{k.hint}</div>
        </div>
      ))}
    </div>
  );
}

export const KpiCards = memo(KpiCardsImpl);
