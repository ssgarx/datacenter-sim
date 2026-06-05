"use client";

import { memo, useEffect, useRef } from "react";
import { inferno, normalizeTemp } from "@/lib/colormap";
import type { CellRegion, StreamMessage } from "@/lib/simulation/types";

interface FieldCanvasProps {
  message: StreamMessage;
  showVectors: boolean;
}

const BUFFER_W = 1024;
const BUFFER_H = 512;
const VECTOR_STRIDE = 6;

function FieldCanvasImpl({ message, showVectors }: FieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { well, scenario } = message;
    const [nx, ny] = well.spatial_resolution;
    const temperature = well.t0_fields.temperature;
    const velX = well.t1_fields.velocity.x;
    const velY = well.t1_fields.velocity.y;

    // Render the temperature field to a small offscreen canvas, then scale up.
    let field = fieldRef.current;
    if (!field || field.width !== nx || field.height !== ny) {
      field = document.createElement("canvas");
      field.width = nx;
      field.height = ny;
      fieldRef.current = field;
    }
    const fctx = field.getContext("2d");
    if (!fctx) return;

    const img = fctx.createImageData(nx, ny);
    for (let j = 0; j < ny; j++) {
      const row = ny - 1 - j; // flip: j increases upward, canvas rows go down
      for (let i = 0; i < nx; i++) {
        const [r, g, b] = inferno(normalizeTemp(temperature[i + j * nx]));
        const p = (row * nx + i) * 4;
        img.data[p] = r;
        img.data[p + 1] = g;
        img.data[p + 2] = b;
        img.data[p + 3] = 255;
      }
    }
    fctx.putImageData(img, 0, 0);

    ctx.imageSmoothingEnabled = true;
    ctx.clearRect(0, 0, BUFFER_W, BUFFER_H);
    ctx.drawImage(field, 0, 0, nx, ny, 0, 0, BUFFER_W, BUFFER_H);

    const sx = BUFFER_W / nx;
    const sy = BUFFER_H / ny;
    const rectOf = (region: CellRegion) => ({
      x: region.i0 * sx,
      y: (ny - 1 - region.j1) * sy,
      w: (region.i1 - region.i0 + 1) * sx,
      h: (region.j1 - region.j0 + 1) * sy,
    });

    if (showVectors) {
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let j = 1; j < ny - 1; j += VECTOR_STRIDE) {
        for (let i = 1; i < nx - 1; i += VECTOR_STRIDE) {
          const k = i + j * nx;
          const cx = (i + 0.5) * sx;
          const cy = (ny - 1 - j + 0.5) * sy;
          const scale = 9;
          const dx = velX[k] * scale;
          const dy = -velY[k] * scale; // screen y is inverted
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + dx, cy + dy);
        }
      }
      ctx.stroke();
    }

    // CRAC units along the ceiling.
    for (const crac of scenario.cracs) {
      const r = rectOf(crac.region);
      ctx.lineWidth = 2;
      if (crac.active) {
        ctx.fillStyle = "rgba(56,189,248,0.18)";
        ctx.strokeStyle = "rgba(56,189,248,0.9)";
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = "rgba(239,68,68,0.18)";
        ctx.strokeStyle = "rgba(239,68,68,0.9)";
        ctx.setLineDash([6, 4]);
      }
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(226,232,240,0.95)";
      ctx.font = "11px ui-monospace, monospace";
      ctx.fillText(
        crac.active ? crac.label : `${crac.label} OFF`,
        r.x + 4,
        r.y + 13,
      );
    }

    // Server racks on the floor.
    for (const rack of scenario.racks) {
      const r = rectOf(rack.region);
      ctx.fillStyle = "rgba(15,23,42,0.55)";
      ctx.strokeStyle = "rgba(148,163,184,0.9)";
      ctx.lineWidth = 2;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = "rgba(226,232,240,0.95)";
      ctx.font = "11px ui-monospace, monospace";
      ctx.fillText(rack.id, r.x + 4, r.y + r.h - 6);
    }
  }, [message, showVectors]);

  return (
    <canvas
      ref={canvasRef}
      width={BUFFER_W}
      height={BUFFER_H}
      className="w-full rounded-lg border border-slate-800 bg-slate-950"
    />
  );
}

export const FieldCanvas = memo(FieldCanvasImpl);
