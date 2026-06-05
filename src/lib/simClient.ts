import type { ControlCommand } from "./simulation/types";

/** Send a control command to the simulation engine. */
export async function sendControl(cmd: ControlCommand): Promise<void> {
  await fetch("/api/sim/control", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
  });
}
