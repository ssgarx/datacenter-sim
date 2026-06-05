import { ASHRAE_CLASSES, THRESHOLDS, rackLoadKw } from "./simulation/scenario";
import type {
  ControlCommand,
  ScenarioState,
  StreamMessage,
} from "./simulation/types";

/**
 * Interpretation layer: turn the raw Well-format simulation fields into the
 * operational status a data-center operator actually cares about. Everything
 * here is derived client-side from the temperature field plus rack geometry,
 * which is the whole point -- we read meaning out of the physics output.
 */

export type ThermalLevel = "ok" | "elevated" | "high" | "critical";

export function thermalLevel(tempC: number): ThermalLevel {
  if (tempC > THRESHOLDS.criticalC) return "critical";
  if (tempC > THRESHOLDS.allowableMaxC) return "high";
  if (tempC > THRESHOLDS.recommendedMaxC) return "elevated";
  return "ok";
}

const LEVEL_RANK: Record<ThermalLevel, number> = {
  ok: 0,
  elevated: 1,
  high: 2,
  critical: 3,
};

export function worstLevel(levels: ThermalLevel[]): ThermalLevel {
  return levels.reduce<ThermalLevel>(
    (acc, l) => (LEVEL_RANK[l] > LEVEL_RANK[acc] ? l : acc),
    "ok",
  );
}

export interface RackMetric {
  id: string;
  label: string;
  loadKw: number;
  load: number;
  ratedKw: number;
  intakeC: number;
  level: ThermalLevel;
}

export interface Alert {
  id: string;
  level: Exclude<ThermalLevel, "ok"> | "info";
  message: string;
}

export type AshraeClass = (typeof ASHRAE_CLASSES)[number]["id"] | "out-of-range";

/** Regulatory / safety standing of the room against ASHRAE TC 9.9. */
export interface SafetyAssessment {
  /** Most stringent ASHRAE class whose allowable envelope still contains the hottest intake. */
  ashraeClass: AshraeClass;
  /** True while the hottest intake stays within the A1 allowable limit. */
  compliant: boolean;
  /** Degrees of headroom from the hottest intake to the critical limit. */
  marginC: number;
  status: ThermalLevel;
}

export type EfficiencyRating = "efficient" | "moderate" | "poor";

/** Energy standing of the facility derived from load and cooling demand. */
export interface EnergyAssessment {
  pue: number;
  itKw: number;
  coolingKw: number;
  overheadKw: number;
  totalFacilityKw: number;
  rating: EfficiencyRating;
}

export type RecommendationKind =
  | "raise-setpoint"
  | "lower-setpoint"
  | "restore-cooling"
  | "none";

/** A single actionable recommendation that balances safety against energy. */
export interface Recommendation {
  kind: RecommendationKind;
  level: Exclude<ThermalLevel, "ok"> | "info";
  message: string;
  /** Estimated facility cooling power saved if applied (kW), when relevant. */
  estSavingsKw?: number;
  /** The control command that enacts the recommendation, if any. */
  action?: ControlCommand;
}

export interface DerivedMetrics {
  rackMetrics: RackMetric[];
  maxInletC: number;
  meanAirC: number;
  hotspotPct: number;
  totalItKw: number;
  estimatedPue: number;
  coolingKw: number;
  activeCracs: number;
  totalCracs: number;
  overall: ThermalLevel;
  alerts: Alert[];
  safety: SafetyAssessment;
  energy: EnergyAssessment;
  recommendation: Recommendation;
}

/** Rough industry rule of thumb: each +1 C of cooling-supply setpoint cuts
 * chiller/compressor energy by ~3%. Used only to size a recommendation. */
const COOLING_SAVINGS_PER_C = 0.03;

function efficiencyRating(pue: number): EfficiencyRating {
  if (pue <= 1.4) return "efficient";
  if (pue <= 1.7) return "moderate";
  return "poor";
}

function assessSafety(maxInletC: number): SafetyAssessment {
  const cls = ASHRAE_CLASSES.find((c) => maxInletC <= c.allowableMaxC);
  return {
    ashraeClass: cls ? cls.id : "out-of-range",
    compliant: maxInletC <= THRESHOLDS.allowableMaxC,
    marginC: THRESHOLDS.criticalC - maxInletC,
    status: thermalLevel(maxInletC),
  };
}

/**
 * Turn the current thermal/energy picture into one concrete next action.
 * When the room is unsafe we prioritise pulling temperatures down (restore
 * cooling, then lower the setpoint). When there is ample headroom we trade it
 * for energy savings by raising the setpoint. Otherwise we hold steady.
 */
function buildRecommendation(
  maxInletC: number,
  overall: ThermalLevel,
  scenario: ScenarioState,
  coolingKw: number,
): Recommendation {
  const setpoint = scenario.coolingSetpointC;
  const offline = scenario.cracs.find((c) => !c.active);

  if (overall === "critical" || overall === "high") {
    if (offline) {
      return {
        kind: "restore-cooling",
        level: "high",
        message: `${offline.label} is offline while intake temperatures breach the safe envelope. Restore it to recover cooling capacity.`,
        action: { type: "setCrac", cracId: offline.id, active: true },
      };
    }
    const target = Math.max(8, setpoint - 2);
    return {
      kind: "lower-setpoint",
      level: overall === "critical" ? "critical" : "high",
      message: `Hotspots exceed the ASHRAE allowable limit. Lower the cooling setpoint to ${target}\u00b0C to bring intake temperatures back into range.`,
      action: { type: "setCoolingSetpoint", valueC: target },
    };
  }

  if (maxInletC < THRESHOLDS.recommendedMaxC - 4 && setpoint < 24) {
    const target = Math.min(24, setpoint + 2);
    const estSavingsKw = coolingKw * COOLING_SAVINGS_PER_C * (target - setpoint);
    return {
      kind: "raise-setpoint",
      level: "info",
      message: `Hottest intake sits ${(THRESHOLDS.recommendedMaxC - maxInletC).toFixed(1)}\u00b0C below the recommended limit. Raise the setpoint to ${target}\u00b0C to cut cooling energy while staying compliant.`,
      estSavingsKw,
      action: { type: "setCoolingSetpoint", valueC: target },
    };
  }

  return {
    kind: "none",
    level: "info",
    message: "Cooling is well matched to load \u2014 no action needed.",
  };
}

/**
 * Average air temperature in a rack's exhaust zone: the band of cells directly
 * above the unit where hot air collects. This is the operationally meaningful
 * "rack temperature" -- far more diagnostic of overheating than a single cell.
 */
function rackZoneTemp(
  temperature: number[],
  nx: number,
  ny: number,
  region: { i0: number; i1: number; j1: number },
): number {
  const jStart = region.j1;
  const jEnd = Math.min(ny - 2, region.j1 + 5);
  let sum = 0;
  let n = 0;
  for (let j = jStart; j <= jEnd; j++) {
    for (let i = region.i0; i <= region.i1; i++) {
      sum += temperature[i + j * nx];
      n++;
    }
  }
  return n > 0 ? sum / n : NaN;
}

export function deriveMetrics(msg: StreamMessage): DerivedMetrics {
  const { well, scenario } = msg;
  const [nx, ny] = well.spatial_resolution;
  const temperature = well.t0_fields.temperature;

  const rackMetrics: RackMetric[] = scenario.racks.map((rack) => {
    const intakeC = rackZoneTemp(temperature, nx, ny, rack.region);
    return {
      id: rack.id,
      label: rack.label,
      loadKw: rackLoadKw(rack),
      load: rack.load,
      ratedKw: rack.ratedKw,
      intakeC,
      level: thermalLevel(intakeC),
    };
  });

  // Interior statistics (exclude the wall ring).
  let maxInletC = -Infinity;
  let sum = 0;
  let count = 0;
  let hotspots = 0;
  for (let j = 1; j < ny - 1; j++) {
    for (let i = 1; i < nx - 1; i++) {
      const c = temperature[i + j * nx];
      sum += c;
      count++;
      if (c > maxInletC) maxInletC = c;
      if (c > THRESHOLDS.allowableMaxC) hotspots++;
    }
  }
  const meanAirC = count > 0 ? sum / count : scenario.ambientC;
  const hotspotPct = count > 0 ? (hotspots / count) * 100 : 0;

  const totalItKw = rackMetrics.reduce((a, r) => a + r.loadKw, 0);
  const activeCracs = scenario.cracs.filter((c) => c.active).length;
  const totalCracs = scenario.cracs.length;

  // Estimated cooling power: COP degrades as the room heats up. A healthy
  // room (~18C) cools efficiently; hotspots force the plant to work harder.
  const cop = Math.max(2, Math.min(6, 6 - 0.12 * (maxInletC - 18)));
  const coolingKw = totalItKw > 0 ? totalItKw / cop : 0;
  const overheadKw = totalItKw * 0.1; // distribution, lighting, etc.
  const estimatedPue =
    totalItKw > 0 ? (totalItKw + coolingKw + overheadKw) / totalItKw : 1;

  const alerts: Alert[] = [];
  for (const r of rackMetrics) {
    if (r.level === "critical") {
      alerts.push({
        id: `rack-${r.id}`,
        level: "critical",
        message: `${r.label} intake ${r.intakeC.toFixed(1)}C exceeds critical limit (${THRESHOLDS.criticalC}C).`,
      });
    } else if (r.level === "high") {
      alerts.push({
        id: `rack-${r.id}`,
        level: "high",
        message: `${r.label} intake ${r.intakeC.toFixed(1)}C above allowable (${THRESHOLDS.allowableMaxC}C).`,
      });
    } else if (r.level === "elevated") {
      alerts.push({
        id: `rack-${r.id}`,
        level: "elevated",
        message: `${r.label} intake ${r.intakeC.toFixed(1)}C above recommended (${THRESHOLDS.recommendedMaxC}C).`,
      });
    }
  }
  for (const c of scenario.cracs) {
    if (!c.active) {
      alerts.push({
        id: `crac-${c.id}`,
        level: "high",
        message: `${c.label} offline - reduced cooling capacity.`,
      });
    }
  }
  if (alerts.length === 0) {
    alerts.push({
      id: "all-clear",
      level: "info",
      message: "All racks within recommended thermal envelope.",
    });
  }

  const overall = worstLevel(rackMetrics.map((r) => r.level));

  const safety = assessSafety(maxInletC);
  const energy: EnergyAssessment = {
    pue: estimatedPue,
    itKw: totalItKw,
    coolingKw,
    overheadKw,
    totalFacilityKw: totalItKw + coolingKw + overheadKw,
    rating: efficiencyRating(estimatedPue),
  };
  const recommendation = buildRecommendation(
    maxInletC,
    overall,
    scenario,
    coolingKw,
  );

  return {
    rackMetrics,
    maxInletC,
    meanAirC,
    hotspotPct,
    totalItKw,
    estimatedPue,
    coolingKw,
    activeCracs,
    totalCracs,
    overall,
    alerts,
    safety,
    energy,
    recommendation,
  };
}
