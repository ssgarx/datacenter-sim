"use client";

import { useEffect, useRef, useState } from "react";
import type { StreamMessage } from "@/lib/simulation/types";

export type ConnectionStatus = "connecting" | "live" | "error";

interface StreamResult {
  message: StreamMessage | null;
  status: ConnectionStatus;
}

/**
 * Subscribe to the server's SSE simulation stream. Returns the latest
 * Well-format frame plus the connection status. EventSource reconnects
 * automatically; we surface the state for the UI.
 */
export function useSimulationStream(): StreamResult {
  const [message, setMessage] = useState<StreamMessage | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const sourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const source = new EventSource("/api/sim/stream");
    sourceRef.current = source;

    source.onopen = () => setStatus("live");
    source.onmessage = (event) => {
      try {
        setMessage(JSON.parse(event.data) as StreamMessage);
        setStatus("live");
      } catch {
        // Ignore malformed frames.
      }
    };
    source.onerror = () => setStatus("error");

    return () => {
      source.close();
      sourceRef.current = null;
    };
  }, []);

  return { message, status };
}
