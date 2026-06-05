import { getEngine } from "@/lib/simulation/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The Well-equivalent dataset descriptor (their `dataset_name.yaml`). */
export async function GET() {
  return Response.json(getEngine().getMetadata());
}
