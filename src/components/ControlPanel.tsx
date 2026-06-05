"use client";

import { memo, useCallback } from "react";
import { sendControl } from "@/lib/simClient";
import type { ScenarioState } from "@/lib/simulation/types";

interface ControlPanelProps {
  scenario: ScenarioState;
  showVectors: boolean;
  onToggleVectors: (next: boolean) => void;
}

function ControlPanelImpl({
  scenario,
  showVectors,
  onToggleVectors,
}: ControlPanelProps) {
  const togglePlay = useCallback(() => {
    sendControl({ type: scenario.running ? "pause" : "play" });
  }, [scenario.running]);

  const reset = useCallback(() => {
    sendControl({ type: "reset" });
  }, []);

  const onSetpoint = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      sendControl({ type: "setCoolingSetpoint", valueC: Number(e.target.value) });
    },
    [],
  );

  const onRackLoad = useCallback(
    (rackId: string, value: number) => {
      sendControl({ type: "setRackLoad", rackId, load: value / 100 });
    },
    [],
  );

  const onToggleCrac = useCallback(
    (cracId: string, active: boolean) => {
      sendControl({ type: "setCrac", cracId, active });
    },
    [],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={togglePlay}
          className="flex-1 rounded-md bg-sky-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-sky-500"
        >
          {scenario.running ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          onClick={reset}
          className="rounded-md border border-slate-700 px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
        >
          Reset
        </button>
        <button
          type="button"
          onClick={() => onToggleVectors(!showVectors)}
          className={`rounded-md border px-3 py-2 text-sm font-medium transition ${
            showVectors
              ? "border-sky-500/50 bg-sky-500/10 text-sky-300"
              : "border-slate-700 text-slate-300 hover:bg-slate-800"
          }`}
        >
          Airflow
        </button>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Cooling setpoint</span>
          <span className="font-mono tabular-nums text-slate-200">
            {scenario.coolingSetpointC.toFixed(0)}&deg;C
          </span>
        </div>
        <input
          type="range"
          min={8}
          max={24}
          step={1}
          value={scenario.coolingSetpointC}
          onChange={onSetpoint}
          className="mt-1 w-full accent-sky-500"
        />
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="panel-title">Rack load</h3>
        {scenario.racks.map((rack) => (
          <div key={rack.id}>
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{rack.label}</span>
              <span className="font-mono tabular-nums text-slate-200">
                {Math.round(rack.load * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(rack.load * 100)}
              onChange={(e) => onRackLoad(rack.id, Number(e.target.value))}
              className="mt-1 w-full accent-orange-500"
            />
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="panel-title">CRAC units</h3>
        <div className="flex flex-wrap gap-2">
          {scenario.cracs.map((crac) => (
            <button
              key={crac.id}
              type="button"
              onClick={() => onToggleCrac(crac.id, !crac.active)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                crac.active
                  ? "border-sky-500/50 bg-sky-500/10 text-sky-300"
                  : "border-red-500/50 bg-red-500/10 text-red-300"
              }`}
            >
              {crac.label}: {crac.active ? "ON" : "OFF"}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export const ControlPanel = memo(ControlPanelImpl);
