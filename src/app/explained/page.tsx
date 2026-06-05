import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How it works  Data Center Thermal Monitor",
  description:
    "An in-depth, Q&A walkthrough of the data-center thermal/energy/safety simulation: the physics, the Well-format data, the architecture, and the decision layer.",
};

interface TocItem {
  id: string;
  label: string;
}

const TOC: TocItem[] = [
  { id: "overview", label: "1 · Overview & brief" },
  { id: "the-well", label: "2 · The Well" },
  { id: "physics", label: "3 · The physics" },
  { id: "architecture", label: "4 · Architecture & data flow" },
  { id: "thermal", label: "5 · Thermal pillar" },
  { id: "energy", label: "6 · Energy pillar" },
  { id: "safety", label: "7 · Safety pillar" },
  { id: "decision", label: "8 · The decision layer" },
  { id: "limits", label: "9 · Limits & production path" },
  { id: "stack", label: "10 · Stack & file map" },
];

function Section({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-400/80">
        {eyebrow}
      </p>
      <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-100">
        {title}
      </h2>
      <div className="mt-4 space-y-3">{children}</div>
    </section>
  );
}

function QA({ q, children }: { q: string; children: ReactNode }) {
  return (
    <div className="qa-card">
      <div className="flex gap-3">
        <span className="qa-badge">Q</span>
        <h3 className="pt-px text-sm font-semibold text-slate-100">{q}</h3>
      </div>
      <div className="qa-answer">{children}</div>
    </div>
  );
}

export default function ExplainedPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-10 border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1100px] items-center justify-between gap-3 px-4 py-3 lg:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500/25 to-sky-500/5 text-sky-300 ring-1 ring-inset ring-sky-400/20">
              <span className="font-mono text-sm font-semibold">DC</span>
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight text-slate-100">
                How it works
              </h1>
              <p className="font-mono text-[11px] text-slate-500">
                thermal &middot; energy &middot; safety &mdash; explained
              </p>
            </div>
          </div>
          <Link
            href="/"
            className="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
          >
            &larr; Live dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1100px] flex-1 gap-8 px-4 py-8 lg:grid-cols-[210px_minmax(0,1fr)] lg:px-6">
        <nav className="hidden lg:block">
          <div className="sticky top-24">
            <p className="panel-title mb-3">On this page</p>
            <ul className="space-y-1.5 text-sm">
              {TOC.map((t) => (
                <li key={t.id}>
                  <a
                    href={`#${t.id}`}
                    className="block rounded px-2 py-1 text-slate-400 transition-colors hover:bg-slate-900 hover:text-slate-100"
                  >
                    {t.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <article className="min-w-0 space-y-12">
          <div className="panel">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-100">
              What I built: a physics-driven thermal, energy &amp; safety
              monitor for a data center
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              I built a live 2D simulation of the air inside a data-center
              aisle, and on top of it I layered the read-outs an operator
              actually needs: where it is overheating, what cooling is costing,
              how it sits against ASHRAE safety limits, and the part I cared
              about most what to do next. Below I walk through every layer I
              built, from the fluid solver up to the one-click recommendations,
              and the decisions I made along the way.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-[11px]">
              {[
                "Boussinesq convection",
                "Well-format stream",
                "SSE @ ~8 fps",
                "ASHRAE TC 9.9",
                "PUE / COP model",
              ].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-slate-700/70 bg-slate-900/60 px-2.5 py-1 font-mono text-slate-400"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <Section id="overview" eyebrow="Section 1" title="Overview & brief">
            <QA q="What is this product, in one sentence?">
              <p>
                I built a live{" "}
                <strong>2D thermal simulation of a data-center aisle</strong>{" "}
                that streams physics fields to a browser dashboard, and I turn
                those fields into operator-facing <strong>thermal</strong>,{" "}
                <strong>energy-efficiency</strong>, and <strong>safety</strong>{" "}
                intelligence plus recommendations you can act on.
              </p>
            </QA>
            <QA q="What was the assignment brief?">
              <p>
                I was asked to take the open-source physics framework{" "}
                <strong>The Well</strong> and show how I&apos;d configure it for
                a <strong>data center</strong> to solve three things:{" "}
                <strong>thermal</strong> behaviour, <strong>energy</strong>{" "}
                efficiency, and <strong>safety</strong> regulation. I read the
                brief as two questions about me{" "}
                <em>how well I understand the physics</em> and{" "}
                <em>how well I turn that physics into a solution</em> so
                that&apos;s what I optimised for.
              </p>
            </QA>
            <QA q="How does it map to an &ldquo;operating system for physical assets&rdquo;?">
              <p>
                The product you&apos;re building ingests machine{" "}
                <strong>telemetry</strong>, runs <strong>physics</strong> over
                it, and tells the engineer in front of the asset what to do. I
                built this as a self-contained microcosm of exactly that loop:{" "}
                <code>
                  simulated telemetry → physics solver → derived KPIs → safety +
                  energy decisions → one-click action
                </code>
                . I picked the data center because it&apos;s your first
                vertical, but I kept the pattern generic so it carries over to
                any asset with a governing physics.
              </p>
            </QA>
          </Section>

          <Section id="the-well" eyebrow="Section 2" title="The Well">
            <QA q="What is The Well?">
              <p>
                The Well (Polymathic AI) is a large open collection of{" "}
                <strong>physics-simulation datasets</strong> (~15 TB) stored as
                HDF5, with PyTorch loaders and benchmarks. When I dug into it I
                realised it&apos;s{" "}
                <strong>
                  reference data for training physics surrogate /
                  neural-operator models
                </strong>{" "}
                not a live, configurable simulator so I had to decide how to
                &ldquo;use&rdquo; it for a live data-center demo.
              </p>
            </QA>
            <QA q="Why is its rayleigh_benard dataset the right analogy?">
              <p>
                I anchored on its <code>rayleigh_benard</code> dataset.
                Rayleigh&ndash;B&eacute;nard convection is a fluid heated from
                below and cooled from above warm fluid rises, cool fluid sinks,
                and convection cells form. I realised a data center is the same
                system:{" "}
                <strong>the racks are the hot plate on the floor</strong> and{" "}
                <strong>
                  the CRAC units are the cold plate at the ceiling
                </strong>
                . So I reproduced that physics, because it is the same physics
                that drives hot-air recirculation in a real server room.
              </p>
            </QA>
            <QA q="Does this app use The Well's real data?">
              <p>
                No and I checked that mocking was acceptable before I went this
                route. My telemetry is <strong>mocked</strong>, but I mock it
                with a <strong>real convection solver</strong>, so the data is
                physically consistent rather than hand-faked. That was a
                deliberate call: I reproduce the same <em>physics</em> and the
                same <em>data shape</em> as The Well, without depending on its
                HDF5 archive.
              </p>
            </QA>
            <QA q="How does the wire format mirror The Well?">
              <p>
                I shaped every streamed frame to group fields by tensor rank,
                exactly like The Well&apos;s schema:
              </p>
              <pre className="doc-pre">{`t0_fields (scalars):  temperature, pressure, power_density
t1_fields (vectors):  velocity { x, y }
t2_fields (tensors):  {} (none)`}</pre>
              <p>
                I mirrored the top-level descriptors (<code>dataset_name</code>,{" "}
                <code>grid_type</code>, <code>n_spatial_dims</code>,{" "}
                <code>spatial_resolution</code>) and a metadata document on
                their <code>dataset_name.yaml</code>. I&apos;ll be upfront about
                the gap I left: I emit <strong>quantized JSON over SSE</strong>,
                not <code>float32</code> HDF5 arrays of shape{" "}
                <code>(n_traj, n_steps, W, H)</code> so it is Well-
                <em>shaped</em>, not byte-compatible with their loaders. The
                code is in <code>src/lib/simulation/wellFormat.ts</code>.
              </p>
            </QA>
          </Section>

          <Section id="physics" eyebrow="Section 3" title="The physics">
            <QA q="What physical system is being modelled?">
              <p>
                I model incompressible airflow in an{" "}
                <strong>8 m &times; 4 m</strong> aisle cross-section,
                discretised on a <strong>128 &times; 64</strong> grid (a 126
                &times; 62 interior plus a one-cell wall ring). Each cell is
                ~6.25 cm square. I track velocity <code>(u, v)</code>,
                temperature <code>T</code>, and pressure <code>p</code> in every
                cell.
              </p>
            </QA>
            <QA q="What equations and numerical method?">
              <p>
                I solve the incompressible Navier&ndash;Stokes equations with a{" "}
                <strong>Boussinesq buoyancy</strong> term, coupled to an
                advection&ndash;diffusion equation for temperature. I
                implemented{" "}
                <strong>Jos Stam&apos;s &ldquo;Stable Fluids&rdquo;</strong>{" "}
                method by hand (<code>src/lib/simulation/solver.ts</code>):
              </p>
              <ul className="ml-4 list-disc space-y-1 text-slate-400">
                <li>
                  I use <strong>semi-Lagrangian advection</strong> tracing each
                  cell backwards along the velocity field, which is
                  unconditionally stable.
                </li>
                <li>
                  I solve diffusion implicitly with{" "}
                  <strong>Jacobi/Gauss&ndash;Seidel</strong> (18 iterations) for
                  viscosity and thermal diffusion.
                </li>
                <li>
                  I add a <strong>pressure projection</strong>{" "}
                  (Helmholtz&ndash;Hodge) to remove divergence so the flow stays
                  incompressible (<code>∇·u = 0</code>).
                </li>
              </ul>
            </QA>
            <QA q="Walk me through one simulation step.">
              <p>
                On each tick I run <code>velocityStep()</code> then{" "}
                <code>temperatureStep()</code>:
              </p>
              <pre className="doc-pre">{`velocityStep:
  v += dt · buoyancy · (T − T_ambient)   // warm air accelerates up
  diffuse(u), diffuse(v)                  // viscosity ν = 0.05
  project(u, v)                           // enforce incompressibility
  advect(u), advect(v)                    // move the velocity field
  project(u, v)                           // re-project

temperatureStep:
  T += heatSource · dt                    // rack heat injection
  T += mask · coolingRate · dt · (T_set − T)   // CRAC cooling
  diffuse(T)                              // diffusivity κ = 0.06
  advect(T, u, v)                         // carry heat with the air`}</pre>
              <p>
                The parameters I chose: <code>buoyancy = 1.2</code>,{" "}
                <code>ambient = 22&deg;C</code>, <code>coolingRate = 2/s</code>,
                and a cooling setpoint that defaults to <code>18&deg;C</code> (I
                clamp it to 8&ndash;24).
              </p>
            </QA>
            <QA q="What are the boundary conditions?">
              <p>
                I modelled it as a <strong>closed room</strong>. I reflect the
                normal velocity component at the walls (
                <strong>no through-flow</strong>) with free-slip tangential
                flow, and I use <strong>insulated (Neumann)</strong> walls for
                the scalar fields. So heat leaves the domain <em>only</em>{" "}
                through the CRAC cooling source term at the ceiling a choice I
                made on purpose so that cooling capacity is the limiting factor,
                just like a real sealed hot/cold aisle. It&apos;s in{" "}
                <code>setBoundary()</code>.
              </p>
            </QA>
            <QA q="Is it numerically stable at this timestep?">
              <p>
                Yes, and that&apos;s exactly why I chose this method.
                Semi-Lagrangian advection is unconditionally stable regardless
                of CFL number, and I solve diffusion implicitly, so I can run{" "}
                <code>dt = 0.12 s</code> with 18 iterations safely. I tick every{" "}
                <code>120 ms</code> (~8 fps) and advance <code>0.12 s</code> of
                simulated time per tick roughly real time. I also run a{" "}
                <strong>60-step warmup</strong> on startup and reset so the
                dashboard opens onto fully developed convection instead of a
                cold room.
              </p>
            </QA>
          </Section>

          <Section
            id="architecture"
            eyebrow="Section 4"
            title="Architecture & data flow"
          >
            <QA q="How does data get from the simulation to the screen?">
              <p>Here&apos;s the pipeline I built:</p>
              <pre className="doc-pre">{`SimulationEngine (singleton, server)
   → FluidSolver.step() every 120 ms
   → buildFrame() → Well-format StreamMessage
   → /api/sim/stream (Server-Sent Events)
   → useSimulationStream() hook (browser)
   → deriveMetrics() (interpretation layer)
   → FieldCanvas + KPIs + panels (React)`}</pre>
              <p>
                Controls go the other way: I send them via{" "}
                <code>
                  ControlPanel → sendControl() → POST /api/sim/control → engine
                </code>
                .
              </p>
            </QA>
            <QA q="Why a server-side simulation streamed over SSE?">
              <p>
                I wanted every connected client to see the <em>same</em> room,
                since the physics is stateful and shared. So I run it once on
                the server and broadcast over <strong>SSE</strong> (a simple,
                one-way, auto-reconnecting stream) that keeps all clients in
                sync and keeps the heavy math off the browser. I pinned the
                engine to <code>globalThis</code> so it survives hot reloads and
                is shared across route invocations.
              </p>
            </QA>
            <QA q="How is CPU kept under control?">
              <p>
                I only run the broadcast loop while{" "}
                <code>subscribers.size &gt; 0</code>. When the last dashboard
                disconnects I clear the interval and the simulation idles at
                zero cost, then it resumes on the next connection.
              </p>
            </QA>
            <QA q="Why derive metrics on the client instead of the server?">
              <p>
                I kept a clean separation: the server emits{" "}
                <strong>raw physics</strong> (a faithful Well frame), and my{" "}
                <code>deriveMetrics()</code> on the client turns that into{" "}
                <strong>operational meaning</strong> (intake temps, hotspots,
                PUE, ASHRAE status, recommendations). I did it this way so the
                same raw stream could feed any number of interpretations without
                touching the engine.
              </p>
            </QA>
          </Section>

          <Section id="thermal" eyebrow="Section 5" title="Thermal pillar">
            <QA q="How is a rack's intake temperature computed?">
              <p>
                I don&apos;t read a single cell. My <code>rackZoneTemp()</code>{" "}
                averages the band of cells{" "}
                <strong>directly above each rack</strong> (the exhaust zone
                where hot air collects). I chose a zone average because
                it&apos;s far more diagnostic of a developing hotspot than
                sampling one point.
              </p>
            </QA>
            <QA q="What counts as a hotspot?">
              <p>
                I define the <strong>hotspot area %</strong> as the fraction of
                interior cells whose temperature exceeds the{" "}
                <strong>allowable limit (32&deg;C)</strong>. I added it as a
                room-wide measure of how much of the space has gone out of
                range, to complement the per-rack intake readings.
              </p>
            </QA>
            <QA q="How does rack load become heat?">
              <p>
                Each rack has a rated kW and a 0&ndash;1 load; I inject the
                product as a per-cell heat source (
                <code>HEAT_PER_KW = 0.19 &deg;C/s</code> scaling) across the
                rack&apos;s cells. When you drag a load slider up, I raise the
                source term immediately and the plume above that rack grows.
              </p>
            </QA>
          </Section>

          <Section id="energy" eyebrow="Section 6" title="Energy pillar">
            <QA q="How is PUE estimated?">
              <p>
                I estimate <strong>PUE = (IT + cooling + overhead) / IT</strong>
                . I sum rack kW for IT load, take a flat 10% of IT as overhead
                (distribution, lighting), and derive cooling kW from a
                coefficient-of-performance model.
              </p>
            </QA>
            <QA q="What is the COP model, and why does it matter?">
              <p>
                I made cooling power <code>IT / COP</code>, and I let the COP{" "}
                <strong>degrade as the room heats up</strong>:
              </p>
              <pre className="doc-pre">{`COP = clamp(6 − 0.12 · (maxIntake − 18),  min 2,  max 6)
coolingKw = IT / COP`}</pre>
              <p>
                I modelled it this way so a cool room (~18&deg;C) rejects heat
                efficiently (COP up to 6), while hotspots push the COP toward 2
                so cooling energy and PUE climbs. That was the point: it couples
                the energy pillar directly to the thermal state.
              </p>
            </QA>
            <QA q="How does the recommendation engine save energy?">
              <p>
                My <code>buildRecommendation()</code> balances safety against
                energy. When I see <strong>ample thermal headroom</strong>{" "}
                (hottest intake &gt; 4&deg;C below the recommended limit) I
                propose <strong>raising the cooling setpoint</strong>, and I
                size the saving with an industry rule of thumb:{" "}
                <strong>~3% cooling energy per +1&deg;C</strong> of setpoint.
                When the room is unsafe I do the opposite restore an offline
                CRAC, or lower the setpoint.
              </p>
            </QA>
          </Section>

          <Section id="safety" eyebrow="Section 7" title="Safety pillar">
            <QA q="What safety standard is used?">
              <p>
                I used <strong>ASHRAE TC 9.9</strong>, the thermal guidelines
                for data processing environments. I classify the room into the
                most stringent equipment class whose allowable inlet limit it
                still satisfies:
              </p>
              <pre className="doc-pre">{`A1 ≤ 32°C   enterprise / mission-critical
A2 ≤ 35°C   volume servers / storage
A3 ≤ 40°C   expanded range
A4 ≤ 45°C   widest range
(recommended envelope 18–27°C shared across classes)`}</pre>
            </QA>
            <QA q="What do the thresholds and margin mean?">
              <p>
                I drive the colour-coding off three thresholds:{" "}
                <strong>recommended 27&deg;C</strong>,{" "}
                <strong>allowable 32&deg;C</strong>,{" "}
                <strong>critical 35&deg;C</strong>. I compute the{" "}
                <strong>margin to critical</strong> = 35&deg;C &minus; hottest
                intake the headroom before equipment is at real risk and I plot
                these zones on a safe-envelope bar with a live marker for the
                hottest intake.
              </p>
            </QA>
            <QA q="When do alerts fire?">
              <p>
                I escalate per-rack alerts at each threshold (elevated / high /
                critical), and I fire a separate warning for any{" "}
                <strong>offline CRAC</strong> (reduced cooling capacity). When
                everything is within the recommended envelope, I show an
                all-clear message instead.
              </p>
            </QA>
          </Section>

          <Section id="decision" eyebrow="Section 8" title="The decision layer">
            <QA q="Why is the recommendation the most important part?">
              <p>
                This is the part I focused on. A heat map tells you the room is
                hot; it doesn&apos;t tell you what to do. The brief explicitly
                asked for a <strong>value proposition</strong> and better{" "}
                <strong>decision-making</strong>, so I collapse the thermal +
                energy + safety picture into a single concrete next action, e.g.{" "}
                <em>
                  &ldquo;CRAC 2 is offline while intake breaches the safe
                  envelope restore it&rdquo;
                </em>{" "}
                or{" "}
                <em>
                  &ldquo;5&deg;C of headroom raise the setpoint to 20&deg;C, ~3
                  kW saved.&rdquo;
                </em>
              </p>
            </QA>
            <QA q="Can the operator act on it?">
              <p>
                Yes I attached the exact <code>ControlCommand</code> to every
                recommendation, and the <strong>Apply</strong> button pushes it
                straight to the engine. I did that to turn the dashboard from a
                passive monitor into a{" "}
                <strong>closed-loop decision tool</strong> the same physics →
                guidance → action loop your product runs for real machines.
              </p>
            </QA>
          </Section>

          <Section
            id="limits"
            eyebrow="Section 9"
            title="Limits & production path"
          >
            <QA q="What did you deliberately simplify?">
              <p>
                Here&apos;s what I knowingly left out, and why it&apos;s fine
                for a demo:
              </p>
              <ul className="ml-4 list-disc space-y-1 text-slate-400">
                <li>
                  <strong>2D, not 3D</strong> a single aisle cross-section, not
                  full-room CFD.
                </li>
                <li>
                  <strong>Coarse grid &amp; heuristic constants</strong> I chose
                  plausible COP/PUE and heat-injection coefficients, not ones
                  calibrated to a real facility.
                </li>
                <li>
                  <strong>Dry-bulb only</strong> no humidity, so no full
                  psychrometric ASHRAE envelope.
                </li>
                <li>
                  <strong>Mocked telemetry</strong> and{" "}
                  <strong>JSON, not HDF5</strong> Well-shaped but not
                  byte-compatible.
                </li>
              </ul>
            </QA>
            <QA q="How would you take it to production?">
              <p>Here&apos;s how I&apos;d evolve it:</p>
              <ul className="ml-4 list-disc space-y-1 text-slate-400">
                <li>
                  Ingest real <strong>DCIM/BMS telemetry</strong> (inlet
                  sensors, CRAC status, PDU power) instead of the solver&apos;s
                  synthetic field.
                </li>
                <li>
                  Replace or calibrate the solver with a{" "}
                  <strong>Well-trained neural operator</strong> for fast,
                  data-driven prediction (the &ldquo;physics neural
                  network&rdquo;).
                </li>
                <li>
                  Move to <strong>3D</strong> and add humidity for the full
                  ASHRAE psychrometric envelope.
                </li>
                <li>
                  Historise trends so I can compute a real{" "}
                  <strong>time-to-critical</strong> and predictive alerts.
                </li>
              </ul>
            </QA>
          </Section>

          <Section id="stack" eyebrow="Section 10" title="Stack & file map">
            <QA q="What tech stack did you use?">
              <p>
                I built it on <strong>Next.js 16</strong> (App Router + API
                routes), <strong>React 19</strong>, <strong>TypeScript</strong>,
                and <strong>Tailwind CSS v4</strong>, with HTML5 Canvas for
                rendering. I deliberately avoided external physics and charting
                libraries and hand-wrote the solver and the canvas rendering.
              </p>
            </QA>
            <QA q="How did you organise the code?">
              <p>Here&apos;s where each responsibility lives:</p>
              <pre className="doc-pre">{`src/lib/simulation/
  solver.ts      2D Boussinesq fluid solver (the physics)
  scenario.ts    geometry, heat/cooling maps, ASHRAE classes
  engine.ts      singleton runtime, tick loop, controls
  wellFormat.ts  Well-format metadata + frame serialization
  types.ts       shared types (Well frame, commands, scenario)

src/app/api/sim/
  stream/route.ts    SSE broadcast
  control/route.ts   command ingress
  metadata/route.ts  Well metadata export

src/lib/derive.ts    raw fields → KPIs, ASHRAE safety,
                     energy assessment, recommendation
src/hooks/           useSimulationStream (EventSource)
src/components/       FieldCanvas, KpiCards, EnergyPanel,
                     SafetyPanel, RackList, AlertsFeed, …`}</pre>
            </QA>
          </Section>

          <div className="border-t border-slate-800 pt-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-500"
            >
              Open the live dashboard &rarr;
            </Link>
          </div>
        </article>
      </main>
    </div>
  );
}
