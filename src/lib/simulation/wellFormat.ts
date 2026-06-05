import type { FluidSolver } from "./solver";
import { GRID, SOLVER_DEFAULTS } from "./scenario";
import type {
  CracUnit,
  Rack,
  WellFrame,
  WellMetadata,
} from "./types";

/** Round to fixed decimals to keep the JSON payload compact. */
function quantize(arr: Float32Array, decimals: number): number[] {
  const f = 10 ** decimals;
  const out = new Array<number>(arr.length);
  for (let k = 0; k < arr.length; k++) out[k] = Math.round(arr[k] * f) / f;
  return out;
}

/**
 * Build the Well-equivalent dataset descriptor. Mirrors the structure of a
 * The Well `dataset_name.yaml`: grouped field definitions, documented array
 * shape, boundary conditions, and the domain geometry.
 */
export function buildMetadata(racks: Rack[], cracs: CracUnit[]): WellMetadata {
  return {
    dataset_name: "datacenter_thermal_2d",
    description:
      "Boussinesq convection in a data-center aisle cross-section. Server " +
      "racks act as floor-mounted heat sources; ceiling CRAC units remove " +
      "heat. Analogous to The Well's rayleigh_benard dataset.",
    grid_type: "cartesian",
    n_spatial_dims: 2,
    spatial_resolution: [GRID.NX, GRID.NY],
    domain_size_m: [GRID.WIDTH_M, GRID.HEIGHT_M],
    dimensions: [
      { name: "x", size: GRID.NX, extent_m: GRID.WIDTH_M },
      { name: "y", size: GRID.NY, extent_m: GRID.HEIGHT_M },
    ],
    dt: SOLVER_DEFAULTS.dt,
    sample_shape: {
      n_traj: 1,
      n_steps: "streaming",
      coord1: GRID.NX,
      coord2: GRID.NY,
    },
    t0_fields: [
      {
        name: "temperature",
        symbol: "T",
        units: "degC",
        description: "Air temperature.",
      },
      {
        name: "pressure",
        symbol: "p",
        units: "Pa (relative)",
        description: "Pressure field from the projection step.",
      },
      {
        name: "power_density",
        symbol: "q",
        units: "degC/s",
        description: "Volumetric heat injection rate from rack loads.",
      },
    ],
    t1_fields: [
      {
        name: "velocity",
        symbol: "u",
        units: "cells/s",
        description: "Air velocity vector field (x, y components).",
      },
    ],
    t2_fields: [],
    boundary_conditions: {
      velocity: "no-penetration walls (free-slip tangential)",
      temperature: "insulated walls; heat removed via CRAC source term",
    },
    geometry: { racks, cracs },
  };
}

/** Build the Well-format slice for the current solver state. */
export function buildFrame(
  solver: FluidSolver,
  step: number,
  time: number,
): WellFrame {
  return {
    dataset_name: "datacenter_thermal_2d",
    grid_type: "cartesian",
    n_spatial_dims: 2,
    spatial_resolution: [solver.nx, solver.ny],
    step,
    time: Math.round(time * 1000) / 1000,
    dt: solver.cfg.dt,
    t0_fields: {
      temperature: quantize(solver.temp, 2),
      pressure: quantize(solver.pressure, 3),
      power_density: quantize(solver.heatSource, 4),
    },
    t1_fields: {
      velocity: {
        x: quantize(solver.u, 3),
        y: quantize(solver.v, 3),
      },
    },
    t2_fields: {},
  };
}
