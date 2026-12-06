import AssignmentForm from "@/components/assigning/AssignmentForm";
import AssignmentList from "@/components/assigning/AssignmentList";
import { useTracker } from "@/lib/TrackerContext";
import { useIsManager } from "@/lib/roles";

export default function ApplicationAssigning({ applicationId }) {
  const data = useTracker();
  const isManager = useIsManager();
  return <section className="space-y-4 rounded-lg border border-border p-4">
    <h3 className="text-sm font-semibold">Assigning</h3>
    {isManager ? <AssignmentForm applicationId={applicationId} onAssigned={data.refresh} /> : <p className="text-xs text-muted-foreground">Admins and managers assign applications. Complete your assigned work below with screenshot proof.</p>}
    <AssignmentList applicationId={applicationId} />
  </section>;
}