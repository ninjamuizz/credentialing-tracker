import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { listChartApplications } from "@/lib/chart-fns";

// Reps get every application (chart fields only) for dashboard charts; others use their own data.
export default function useChartApplications(enabled, ownApps) {
  const fetchAll = useServerFn(listChartApplications);
  const [allApps, setAllApps] = useState(null);

  useEffect(() => {
    if (!enabled) return;
    fetchAll().then(setAllApps);
  }, [enabled, fetchAll, ownApps.length]);

  return enabled && allApps ? allApps : ownApps;
}