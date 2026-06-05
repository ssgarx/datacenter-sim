import type { CracUnit, Rack } from "./types";

/**
 * Grid and physical configuration for the aisle cross-section.
 *
 * The grid dimensions include a one-cell wall ring, so the physical interior
 * is (NX-2) x (NY-2). The domain is wider than it is tall, matching a typical
 * row-of-racks aisle viewed end-on.
 */
export const GRID = {
  NX: 128,
  NY: 64,
  /** Physical domain size in metres (width x height). */
  WIDTH_M: 8,
  HEIGHT_M: 4,
} as const;

export const SOLVER_DEFAULTS = {
  dt: 0.12,
  diffusion: 0.06,
  viscosity: 0.05,
  buoyancy: 1.2,
  ambientC: 22,
  iterations: 18,
} as const;

export const DEFAULT_COOLING_SETPOINT_C = 18;

/** ASHRAE-inspired inlet temperature thresholds (deg C). */
export const THRESHOLDS = {
  recommendedMaxC: 27,
  allowableMaxC: 32,
  criticalC: 35,
} as const;

/**
 * ASHRAE TC 9.9 thermal-guideline equipment classes, ordered most-to-least
 * stringent by the maximum allowable inlet (dry-bulb) temperature. The
 * recommended envelope (18-27 C) is shared across classes; the allowable
 * upper bound is what distinguishes them. Used to report which class the
 * room is currently operating within.
 */
export const ASHRAE_CLASSES = [
  { id: "A1", allowableMaxC: 32, note: "Enterprise / mission-critical" },
  { id: "A2", allowableMaxC: 35, note: "Volume servers / storage" },
  { id: "A3", allowableMaxC: 40, note: "Expanded range" },
  { id: "A4", allowableMaxC: 45, note: "Widest range" },
] as const;

/** Heat injected per rack at full load, expressed as deg C / s per cell. */
const HEAT_PER_KW = 0.19;

/**
 * Four racks standing on the floor, evenly spaced across the aisle. Each rack
 * is a block of cells; its `sample` point sits just above the unit where hot
 * exhaust accumulates -- the most diagnostic spot for a developing hotspot.
 */
export function createRacks(): Rack[] {
  const floor = 1;
  const rackHeight = 22;
  const rackWidth = 14;
  const top = floor + rackHeight;
  const specs: { id: string; label: string; centerFrac: number; ratedKw: number; load: number }[] = [
    { id: "R1", label: "Rack A1", centerFrac: 0.18, ratedKw: 12, load: 0.45 },
    { id: "R2", label: "Rack A2", centerFrac: 0.4, ratedKw: 12, load: 0.55 },
    { id: "R3", label: "Rack B1", centerFrac: 0.62, ratedKw: 15, load: 0.5 },
    { id: "R4", label: "Rack B2", centerFrac: 0.84, ratedKw: 15, load: 0.4 },
  ];

  return specs.map((s) => {
    const center = Math.round(s.centerFrac * (GRID.NX - 2)) + 1;
    const i0 = Math.max(1, center - Math.floor(rackWidth / 2));
    const i1 = Math.min(GRID.NX - 2, center + Math.floor(rackWidth / 2));
    return {
      id: s.id,
      label: s.label,
      region: { i0, i1, j0: floor, j1: top },
      sample: { i: center, j: Math.min(GRID.NY - 2, top + 3) },
      ratedKw: s.ratedKw,
      load: s.load,
    };
  });
}

/** Three CRAC return units spanning the ceiling. */
export function createCracs(): CracUnit[] {
  const j0 = GRID.NY - 6;
  const j1 = GRID.NY - 2;
  const segments = 3;
  const span = GRID.NX - 2;
  return Array.from({ length: segments }, (_, idx) => {
    const i0 = 1 + Math.round((idx * span) / segments);
    const i1 = Math.round(((idx + 1) * span) / segments);
    return {
      id: `CRAC${idx + 1}`,
      label: `CRAC ${idx + 1}`,
      region: { i0, i1, j0, j1 },
      active: true,
    };
  });
}

/** Current IT load of a rack in kW. */
export function rackLoadKw(rack: Rack): number {
  return rack.ratedKw * rack.load;
}

/** Rebuild the per-cell heat-source map from current rack loads. */
export function buildHeatSource(
  racks: Rack[],
  nx: number,
  ny: number,
): Float32Array {
  const src = new Float32Array(nx * ny);
  for (const rack of racks) {
    const { i0, i1, j0, j1 } = rack.region;
    const cells = Math.max(1, (i1 - i0 + 1) * (j1 - j0 + 1));
    const perCell = (rackLoadKw(rack) * HEAT_PER_KW * (i1 - i0 + 1) * (j1 - j0 + 1)) / cells;
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        if (i < 1 || i > nx - 2 || j < 1 || j > ny - 2) continue;
        src[i + j * nx] = perCell;
      }
    }
  }
  return src;
}

/** Rebuild the per-cell cooling mask from active CRAC units. */
export function buildCoolingMask(
  cracs: CracUnit[],
  nx: number,
  ny: number,
): Float32Array {
  const mask = new Float32Array(nx * ny);
  for (const crac of cracs) {
    if (!crac.active) continue;
    const { i0, i1, j0, j1 } = crac.region;
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        if (i < 1 || i > nx - 2 || j < 1 || j > ny - 2) continue;
        mask[i + j * nx] = 1;
      }
    }
  }
  return mask;
}
