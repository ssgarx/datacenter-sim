/**
 * 2D Boussinesq fluid solver for the data-center aisle cross-section.
 *
 * Method: Jos Stam's "Stable Fluids" (semi-Lagrangian advection + Jacobi
 * diffusion + pressure projection), with a Boussinesq buoyancy term coupling
 * the temperature field to vertical velocity. This is the same physics that
 * governs Rayleigh-Benard convection -- and, in turn, real data-center hot-air
 * recirculation: warm air rising off the racks, cool supply air sinking.
 *
 * All quantities use grid units (dx = dy = 1 cell). Velocities are in
 * cells/second; the timestep `dt` is in seconds. Temperature is in degrees C.
 *
 * The grid includes one ring of boundary (wall) cells, so the interior runs
 * over i in [1, nx-2], j in [1, ny-2]. j increases upward (j=1 is the floor).
 */

export interface SolverConfig {
  nx: number;
  ny: number;
  dt: number;
  /** Thermal diffusivity (cells^2 / s). */
  diffusion: number;
  /** Kinematic viscosity (cells^2 / s). */
  viscosity: number;
  /** Buoyancy coefficient: vertical accel per degree above ambient. */
  buoyancy: number;
  /** Ambient / reference temperature for the buoyancy term (deg C). */
  ambientC: number;
  /** Jacobi/Gauss-Seidel iterations for diffusion and the pressure solve. */
  iterations: number;
}

type FieldKind = 0 | 1 | 2; // 0: scalar, 1: x-velocity, 2: y-velocity

export class FluidSolver {
  readonly nx: number;
  readonly ny: number;
  readonly size: number;
  cfg: SolverConfig;

  u: Float32Array; // x-velocity
  v: Float32Array; // y-velocity
  u0: Float32Array;
  v0: Float32Array;
  temp: Float32Array; // temperature (deg C)
  temp0: Float32Array;
  pressure: Float32Array;
  divergence: Float32Array;

  /** Per-cell heat injection rate (deg C / s), set by rack loads. */
  heatSource: Float32Array;
  /** Per-cell cooling mask in [0, 1], set by active CRAC units. */
  coolingMask: Float32Array;
  /** Target temperature the cooling cells relax toward (deg C). */
  coolingSetpointC: number;
  /** Relaxation rate for cooling cells (1 / s). */
  coolingRate = 2;

  constructor(cfg: SolverConfig) {
    this.cfg = cfg;
    this.nx = cfg.nx;
    this.ny = cfg.ny;
    this.size = cfg.nx * cfg.ny;
    this.coolingSetpointC = cfg.ambientC;

    const z = () => new Float32Array(this.size);
    this.u = z();
    this.v = z();
    this.u0 = z();
    this.v0 = z();
    this.temp = z();
    this.temp0 = z();
    this.pressure = z();
    this.divergence = z();
    this.heatSource = z();
    this.coolingMask = z();

    this.temp.fill(cfg.ambientC);
    this.temp0.fill(cfg.ambientC);
  }

  ix(i: number, j: number): number {
    return i + j * this.nx;
  }

  reset(): void {
    this.u.fill(0);
    this.v.fill(0);
    this.u0.fill(0);
    this.v0.fill(0);
    this.pressure.fill(0);
    this.divergence.fill(0);
    this.temp.fill(this.cfg.ambientC);
    this.temp0.fill(this.cfg.ambientC);
  }

  step(): void {
    this.velocityStep();
    this.temperatureStep();
  }

  private velocityStep(): void {
    const { dt, viscosity, buoyancy, ambientC, iterations } = this.cfg;
    const { nx, ny, u, v, temp } = this;

    // Boussinesq buoyancy: warm air accelerates upward.
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const k = this.ix(i, j);
        v[k] += dt * buoyancy * (temp[k] - ambientC);
      }
    }

    this.diffuse(1, this.u0, u, viscosity, dt, iterations);
    this.diffuse(2, this.v0, v, viscosity, dt, iterations);
    this.project(this.u0, this.v0, this.pressure, this.divergence, iterations);

    this.advect(1, u, this.u0, this.u0, this.v0, dt);
    this.advect(2, v, this.v0, this.u0, this.v0, dt);
    this.project(u, v, this.pressure, this.divergence, iterations);
  }

  private temperatureStep(): void {
    const { dt, diffusion, iterations } = this.cfg;
    const { nx, ny, temp, heatSource, coolingMask } = this;

    // Rack heat injection and CRAC cooling (explicit source terms).
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const k = this.ix(i, j);
        if (heatSource[k] !== 0) temp[k] += heatSource[k] * dt;
        const m = coolingMask[k];
        if (m !== 0) {
          temp[k] += m * this.coolingRate * dt * (this.coolingSetpointC - temp[k]);
        }
      }
    }

    this.diffuse(0, this.temp0, temp, diffusion, dt, iterations);
    this.advect(0, temp, this.temp0, this.u, this.v, dt);
  }

  private diffuse(
    b: FieldKind,
    out: Float32Array,
    x: Float32Array,
    rate: number,
    dt: number,
    iterations: number,
  ): void {
    const a = dt * rate;
    out.set(x);
    this.linearSolve(b, out, x, a, 1 + 4 * a, iterations);
  }

  private linearSolve(
    b: FieldKind,
    x: Float32Array,
    x0: Float32Array,
    a: number,
    c: number,
    iterations: number,
  ): void {
    const { nx, ny } = this;
    const cRecip = 1 / c;
    for (let n = 0; n < iterations; n++) {
      for (let j = 1; j < ny - 1; j++) {
        for (let i = 1; i < nx - 1; i++) {
          const k = i + j * nx;
          x[k] =
            (x0[k] +
              a * (x[k - 1] + x[k + 1] + x[k - nx] + x[k + nx])) *
            cRecip;
        }
      }
      this.setBoundary(b, x);
    }
  }

  private project(
    velX: Float32Array,
    velY: Float32Array,
    p: Float32Array,
    div: Float32Array,
    iterations: number,
  ): void {
    const { nx, ny } = this;
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const k = i + j * nx;
        div[k] =
          -0.5 * (velX[k + 1] - velX[k - 1] + velY[k + nx] - velY[k - nx]);
        p[k] = 0;
      }
    }
    this.setBoundary(0, div);
    this.setBoundary(0, p);
    this.linearSolve(0, p, div, 1, 4, iterations);

    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const k = i + j * nx;
        velX[k] -= 0.5 * (p[k + 1] - p[k - 1]);
        velY[k] -= 0.5 * (p[k + nx] - p[k - nx]);
      }
    }
    this.setBoundary(1, velX);
    this.setBoundary(2, velY);
  }

  private advect(
    b: FieldKind,
    out: Float32Array,
    x0: Float32Array,
    velX: Float32Array,
    velY: Float32Array,
    dt: number,
  ): void {
    const { nx, ny } = this;
    for (let j = 1; j < ny - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const k = i + j * nx;
        let fx = i - dt * velX[k];
        let fy = j - dt * velY[k];

        if (fx < 0.5) fx = 0.5;
        if (fx > nx - 1.5) fx = nx - 1.5;
        if (fy < 0.5) fy = 0.5;
        if (fy > ny - 1.5) fy = ny - 1.5;

        const i0 = Math.floor(fx);
        const i1 = i0 + 1;
        const j0 = Math.floor(fy);
        const j1 = j0 + 1;

        const s1 = fx - i0;
        const s0 = 1 - s1;
        const t1 = fy - j0;
        const t0 = 1 - t1;

        out[k] =
          s0 * (t0 * x0[i0 + j0 * nx] + t1 * x0[i0 + j1 * nx]) +
          s1 * (t0 * x0[i1 + j0 * nx] + t1 * x0[i1 + j1 * nx]);
      }
    }
    this.setBoundary(b, out);
  }

  /**
   * Closed-room boundaries: walls reflect the normal velocity component
   * (no through-flow, free-slip tangential). Scalars use Neumann (insulated)
   * walls; the CRAC source term handles heat removal at the ceiling.
   */
  private setBoundary(b: FieldKind, x: Float32Array): void {
    const { nx, ny } = this;

    for (let j = 1; j < ny - 1; j++) {
      x[this.ix(0, j)] = b === 1 ? -x[this.ix(1, j)] : x[this.ix(1, j)];
      x[this.ix(nx - 1, j)] =
        b === 1 ? -x[this.ix(nx - 2, j)] : x[this.ix(nx - 2, j)];
    }
    for (let i = 1; i < nx - 1; i++) {
      x[this.ix(i, 0)] = b === 2 ? -x[this.ix(i, 1)] : x[this.ix(i, 1)];
      x[this.ix(i, ny - 1)] =
        b === 2 ? -x[this.ix(i, ny - 2)] : x[this.ix(i, ny - 2)];
    }

    x[this.ix(0, 0)] = 0.5 * (x[this.ix(1, 0)] + x[this.ix(0, 1)]);
    x[this.ix(0, ny - 1)] = 0.5 * (x[this.ix(1, ny - 1)] + x[this.ix(0, ny - 2)]);
    x[this.ix(nx - 1, 0)] = 0.5 * (x[this.ix(nx - 2, 0)] + x[this.ix(nx - 1, 1)]);
    x[this.ix(nx - 1, ny - 1)] =
      0.5 * (x[this.ix(nx - 2, ny - 1)] + x[this.ix(nx - 1, ny - 2)]);
  }
}
