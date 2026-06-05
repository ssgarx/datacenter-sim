"use client";

import { memo } from "react";
import Link from "next/link";
import type { ConnectionStatus } from "@/hooks/useSimulationStream";
import type { ThermalLevel } from "@/lib/derive";
import { LEVEL_STYLES } from "@/lib/levelStyles";

interface HeaderProps {
  status: ConnectionStatus;
  overall: ThermalLevel | null;
  step: number | null;
  time: number | null;
}

const CONNECTION_LABEL: Record<ConnectionStatus, string> = {
  connecting: "Connecting",
  live: "Live",
  error: "Reconnecting",
};

const CONNECTION_DOT: Record<ConnectionStatus, string> = {
  connecting: "bg-yellow-400",
  live: "bg-emerald-400",
  error: "bg-red-400",
};

function HeaderImpl({ status, overall, step, time }: HeaderProps) {
  const level = overall ? LEVEL_STYLES[overall] : null;

  return (
    <header className="sticky top-0 z-10 border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500/25 to-sky-500/5 text-sky-300 ring-1 ring-inset ring-sky-400/20">
            <span className="font-mono text-sm font-semibold">DC</span>
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-slate-100">
              Data Center Thermal Monitor
            </h1>
            <p className="font-mono text-[11px] text-slate-500">
              datacenter_thermal_2d &middot; Well-format simulation
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 font-mono text-xs text-slate-400">
          {step !== null && (
            <span className="hidden sm:inline">
              step{" "}
              <span className="tabular-nums text-slate-200">{step}</span>
            </span>
          )}
          {time !== null && (
            <span className="hidden sm:inline">
              t{" "}
              <span className="tabular-nums text-slate-200">
                {time.toFixed(1)}s
              </span>
            </span>
          )}
          <span className="hidden h-4 w-px bg-slate-800 sm:inline-block" />
          {level && (
            <span
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${level.border} ${level.bg} ${level.text}`}
            >
              <span className={`h-2 w-2 rounded-full ${level.dot}`} />
              {level.label}
            </span>
          )}
          <span className="flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900/60 px-2.5 py-1">
            <span
              className={`h-2 w-2 rounded-full ${CONNECTION_DOT[status]} ${
                status === "live" ? "animate-pulse" : ""
              }`}
            />
            {CONNECTION_LABEL[status]}
          </span>
          <span className="hidden h-4 w-px bg-slate-800 sm:inline-block" />
          <Link
            href="/explained"
            className="rounded-full border border-slate-700 px-2.5 py-1 font-sans text-slate-200 transition hover:bg-slate-800"
          >
            How it works
          </Link>
        </div>
      </div>
    </header>
  );
}

export const Header = memo(HeaderImpl);
