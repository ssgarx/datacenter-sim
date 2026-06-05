/**
 * Shared types for the data-center thermal simulation.
 *
 * The on-the-wire payload deliberately mirrors the logical schema of
 * "The Well" (https://polymathic-ai.org/the_well/): fields are grouped by
 * tensor rank (t0 = scalar, t1 = vector, t2 = tensor) and stored as
 * row-major flattened arrays whose shape is documented in the metadata.
 */

export type Vec2 = { x: number; y: number };

/** A rectangular region expressed in grid-cell indices (inclusive bounds). */
export interface CellRegion {
  i0: number;
  i1: number;
  j0: number;
  j1: number;
}

/** A server rack: a floor-mounted heat source. */
export interface Rack {
  id: string;
  label: string;
  region: CellRegion;
  /** Sample cell used to report the rack's local (intake) temperature. */
  sample: { i: number; j: number };
  /** Rated IT load in kW at 100% utilisation. */
  ratedKw: number;
  /** Current utilisation in [0, 1]. */
  load: number;
}

/** A CRAC / cooling unit mounted along the ceiling return. */
export interface CracUnit {
  id: string;
  label: string;
  region: CellRegion;
  active: boolean;
}

/** Static-ish scenario state shared with the client for UI sync. */
export interface ScenarioState {
  racks: Rack[];
  cracs: CracUnit[];
  coolingSetpointC: number;
  ambientC: number;
  running: boolean;
}

/** Definition of a single physical field, mirroring The Well's metadata. */
export interface FieldDef {
  name: string;
  symbol: string;
  units: string;
  description: string;
}

/** The Well-equivalent dataset descriptor (their `dataset_name.yaml`). */
export interface WellMetadata {
  dataset_name: string;
  description: string;
  grid_type: "cartesian";
  n_spatial_dims: 2;
  /** [nx, ny] including the boundary (wall) cells. */
  spatial_resolution: [number, number];
  /** Physical extent of the domain in metres: [width, height]. */
  domain_size_m: [number, number];
  dimensions: { name: string; size: number; extent_m: number }[];
  /** Simulation timestep in seconds. */
  dt: number;
  /** n_traj is 1 for a single live run; n_steps grows without bound. */
  sample_shape: {
    n_traj: number;
    n_steps: "streaming";
    coord1: number;
    coord2: number;
  };
  t0_fields: FieldDef[];
  t1_fields: FieldDef[];
  t2_fields: FieldDef[];
  boundary_conditions: Record<string, string>;
  geometry: {
    racks: Rack[];
    cracs: CracUnit[];
  };
}

/** The Well-format slice for a single timestep of a single trajectory. */
export interface WellFrame {
  dataset_name: string;
  grid_type: "cartesian";
  n_spatial_dims: 2;
  spatial_resolution: [number, number];
  step: number;
  time: number;
  dt: number;
  t0_fields: {
    temperature: number[];
    pressure: number[];
    power_density: number[];
  };
  t1_fields: {
    velocity: { x: number[]; y: number[] };
  };
  t2_fields: Record<string, never>;
}

/** A streamed message: the Well payload plus live scenario/control state. */
export interface StreamMessage {
  well: WellFrame;
  scenario: ScenarioState;
}

/** Control commands accepted by the engine. */
export type ControlCommand =
  | { type: "play" }
  | { type: "pause" }
  | { type: "reset" }
  | { type: "setRackLoad"; rackId: string; load: number }
  | { type: "setCrac"; cracId: string; active: boolean }
  | { type: "setCoolingSetpoint"; valueC: number };
