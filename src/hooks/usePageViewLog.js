import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { useTracker } from "@/lib/TrackerContext";

/** Writes an activity log entry every time the signed-in person opens a page. */
export default function usePageViewLog() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { logAudit, user } = useTracker();

  useEffect(() => {
    if (user) logAudit("view", "Page", "", `Opened ${pathname}`);
  }, [pathname, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
}