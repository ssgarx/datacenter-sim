"use client";

import { useMemo, useState } from "react";
import { useSimulationStream } from "@/hooks/useSimulationStream";
import { deriveMetrics } from "@/lib/derive";
import { FieldCanvas } from "@/components/FieldCanvas";
import { Legend } from "@/components/Legend";
import { KpiCards } from "@/components/KpiCards";
import { EnergyPanel } from "@/components/EnergyPanel";
import { SafetyPanel } from "@/components/SafetyPanel";
import { ControlPanel } from "@/components/ControlPanel";
import { RackList } from "@/components/RackList";
import { AlertsFeed } from "@/components/AlertsFeed";
import { Header } from "@/components/Header";

export default function Page() {
  const { message, status } = useSimulationStream();
  const [showVectors, setShowVectors] = useState(true);

  const metrics = useMemo(
    () => (message ? deriveMetrics(message) : null),
    [message],
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <Header
        status={status}
        overall={metrics?.overall ?? null}
        step={message?.well.step ?? null}
        time={message?.well.time ?? null}
      />

      {!message || !metrics ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-sm text-slate-400">
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-slate-700 border-t-sky-400" />
          Connecting to simulation stream&hellip;
        </div>
      ) : (
        <main className="mx-auto grid w-full max-w-[1600px] flex-1 gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:p-5">
          <section className="flex flex-col gap-4">
            <div className="panel">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="panel-title">
                  Aisle cross-section &middot; temperature &amp; airflow
                </h2>
                <span className="rounded-full border border-slate-800 bg-slate-950/60 px-2 py-0.5 font-mono text-[10px] tabular-nums text-slate-500">
                  {message.well.spatial_resolution[0]}&times;
                  {message.well.spatial_resolution[1]} grid
                </span>
              </div>
              <FieldCanvas message={message} showVectors={showVectors} />
              <div className="mt-3">
                <Legend />
              </div>
            </div>
            <KpiCards metrics={metrics} />
            <div className="grid gap-4 md:grid-cols-2">
              <div className="panel">
                <EnergyPanel metrics={metrics} />
              </div>
              <div className="panel">
                <SafetyPanel metrics={metrics} />
              </div>
            </div>
          </section>

          <aside className="flex flex-col gap-4">
            <div className="panel">
              <ControlPanel
                scenario={message.scenario}
                showVectors={showVectors}
                onToggleVectors={setShowVectors}
              />
            </div>
            <div className="panel">
              <RackList racks={metrics.rackMetrics} />
            </div>
            <div className="panel">
              <AlertsFeed alerts={metrics.alerts} />
            </div>
          </aside>
        </main>
      )}
    </div>
  );
}
