"use client";

import { memo } from "react";
import type { Alert } from "@/lib/derive";
import { ALERT_STYLES } from "@/lib/levelStyles";

interface AlertsFeedProps {
  alerts: Alert[];
}

function AlertsFeedImpl({ alerts }: AlertsFeedProps) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="panel-title">Alerts</h2>
      <ul className="flex flex-col gap-2">
        {alerts.map((a) => {
          const s = ALERT_STYLES[a.level];
          return (
            <li
              key={a.id}
              className={`rounded-md border px-3 py-2 text-xs ${s.border} ${s.bg} ${s.text}`}
            >
              {a.message}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export const AlertsFeed = memo(AlertsFeedImpl);
