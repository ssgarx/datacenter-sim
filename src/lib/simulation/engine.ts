import { FluidSolver } from "./solver";
import {
  buildCoolingMask,
  buildHeatSource,
  createCracs,
  createRacks,
  DEFAULT_COOLING_SETPOINT_C,
  GRID,
  SOLVER_DEFAULTS,
} from "./scenario";
import { buildFrame, buildMetadata } from "./wellFormat";
import type {
  ControlCommand,
  CracUnit,
  Rack,
  ScenarioState,
  StreamMessage,
  WellMetadata,
} from "./types";

type Subscriber = (msg: StreamMessage) => void;

/** Wall-clock cadence of the broadcast loop (ms). ~8 frames/second. */
const TICK_MS = 120;

/**
 * Singleton simulation runtime. Owns the solver and scenario, advances the
 * physics on a fixed-cadence loop, and broadcasts Well-format frames to all
 * subscribed SSE connections. The loop only runs while there is at least one
 * subscriber, so an idle dashboard costs no CPU.
 */
class SimulationEngine {
  private solver: FluidSolver;
  private racks: Rack[];
  private cracs: CracUnit[];
  private coolingSetpointC = DEFAULT_COOLING_SETPOINT_C;
  private running = true;
  private step = 0;
  private time = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private subscribers = new Set<Subscriber>();

  constructor() {
    this.racks = createRacks();
    this.cracs = createCracs();
    this.solver = new FluidSolver({ ...SOLVER_DEFAULTS, nx: GRID.NX, ny: GRID.NY });
    this.solver.coolingSetpointC = this.coolingSetpointC;
    this.refreshSourceFields();
    this.warmup(60);
  }

  /** Advance several steps so a newly opened dashboard shows live physics. */
  private warmup(steps: number): void {
    for (let i = 0; i < steps; i++) {
      this.solver.step();
      this.step++;
      this.time += this.solver.cfg.dt;
    }
  }

  private refreshSourceFields(): void {
    this.solver.heatSource = buildHeatSource(this.racks, GRID.NX, GRID.NY);
    this.solver.coolingMask = buildCoolingMask(this.cracs, GRID.NX, GRID.NY);
    this.solver.coolingSetpointC = this.coolingSetpointC;
  }

  getMetadata(): WellMetadata {
    return buildMetadata(this.racks, this.cracs);
  }

  private scenarioState(): ScenarioState {
    return {
      racks: this.racks,
      cracs: this.cracs,
      coolingSetpointC: this.coolingSetpointC,
      ambientC: this.solver.cfg.ambientC,
      running: this.running,
    };
  }

  private snapshot(): StreamMessage {
    return {
      well: buildFrame(this.solver, this.step, this.time),
      scenario: this.scenarioState(),
    };
  }

  subscribe(cb: Subscriber): () => void {
    this.subscribers.add(cb);
    cb(this.snapshot());
    this.ensureLoop();
    return () => {
      this.subscribers.delete(cb);
      if (this.subscribers.size === 0) this.stopLoop();
    };
  }

  private ensureLoop(): void {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  private stopLoop(): void {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = null;
  }

  private tick(): void {
    if (this.running) {
      this.solver.step();
      this.step++;
      this.time += this.solver.cfg.dt;
    }
    const msg = this.snapshot();
    for (const cb of this.subscribers) cb(msg);
  }

  control(cmd: ControlCommand): void {
    switch (cmd.type) {
      case "play":
        this.running = true;
        break;
      case "pause":
        this.running = false;
        break;
      case "reset":
        this.solver.reset();
        this.step = 0;
        this.time = 0;
        this.refreshSourceFields();
        this.warmup(60);
        break;
      case "setRackLoad": {
        const rack = this.racks.find((r) => r.id === cmd.rackId);
        if (rack) {
          rack.load = Math.max(0, Math.min(1, cmd.load));
          this.refreshSourceFields();
        }
        break;
      }
      case "setCrac": {
        const crac = this.cracs.find((c) => c.id === cmd.cracId);
        if (crac) {
          crac.active = cmd.active;
          this.refreshSourceFields();
        }
        break;
      }
      case "setCoolingSetpoint":
        this.coolingSetpointC = Math.max(8, Math.min(24, cmd.valueC));
        this.solver.coolingSetpointC = this.coolingSetpointC;
        break;
    }
    // Push an immediate update so controls feel responsive even while paused.
    const msg = this.snapshot();
    for (const cb of this.subscribers) cb(msg);
  }
}

/**
 * Persist the engine across Next.js hot-reloads / route invocations via the
 * global object so the simulation state is shared by all connections.
 */
const globalForEngine = globalThis as unknown as {
  __dcSimEngine?: SimulationEngine;
};

export function getEngine(): SimulationEngine {
  if (!globalForEngine.__dcSimEngine) {
    globalForEngine.__dcSimEngine = new SimulationEngine();
  }
  return globalForEngine.__dcSimEngine;
}
