import { getEngine } from "@/lib/simulation/engine";
import type { ControlCommand } from "@/lib/simulation/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_TYPES = new Set([
  "play",
  "pause",
  "reset",
  "setRackLoad",
  "setCrac",
  "setCoolingSetpoint",
]);

export async function POST(request: Request) {
  let cmd: ControlCommand;
  try {
    cmd = (await request.json()) as ControlCommand;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!cmd || typeof cmd.type !== "string" || !VALID_TYPES.has(cmd.type)) {
    return Response.json({ error: "Unknown command" }, { status: 400 });
  }

  getEngine().control(cmd);
  return Response.json({ ok: true });
}
