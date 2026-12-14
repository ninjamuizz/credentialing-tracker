import CompletionProof from "@/components/assigning/CompletionProof";
import ProofImage from "@/components/assigning/ProofImage";
import ReplaceProof from "@/components/assigning/ReplaceProof";
import { useTracker } from "@/lib/TrackerContext";
import { formatDateTime } from "@/lib/tracker";
import { useIsManager } from "@/lib/roles";
import RemoveAssignmentButton from "@/components/assigning/RemoveAssignmentButton";

export default function AssignmentCard({ assignment }) {
  const { user } = useTracker();
  const isManager = useIsManager();
  const mine = assignment.assignee_email.toLowerCase() === user?.email?.toLowerCase();
  return <article className="rounded-lg border border-border bg-card p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">{assignment.payer_name} · {assignment.provider_name}</h3><span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium">{assignment.status === "done" ? "Done" : "Assigned"}</span></div>
    <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
      <div><dt className="text-muted-foreground">Assigned to</dt><dd>{assignment.assignee_name} · {assignment.assignee_email}</dd></div>
      <div><dt className="text-muted-foreground">Assigned by</dt><dd>{assignment.assigned_by} · {assignment.assigned_by_email}</dd></div>
      <div><dt className="text-muted-foreground">Assigned on</dt><dd>{formatDateTime(assignment.assigned_at)}</dd></div>
      {assignment.completed_at ? <div><dt className="text-muted-foreground">Completed on</dt><dd>{formatDateTime(assignment.completed_at)} · {assignment.completed_by_email}</dd></div> : null}
    </dl>
    {assignment.instructions ? <p className="mt-3 whitespace-pre-wrap break-words text-xs">{assignment.instructions}</p> : null}
    {assignment.completion_notes ? <p className="mt-3 whitespace-pre-wrap break-words text-xs">{assignment.completion_notes}</p> : null}
    {assignment.proof_file_uri ? <ProofImage uri={assignment.proof_file_uri} name={assignment.proof_file_name} /> : null}
    {(mine || isManager) && assignment.status === "done" ? <ReplaceProof assignment={assignment} /> : null}
    {mine && assignment.status === "assigned" ? <CompletionProof assignment={assignment} /> : null}
    {isManager ? <RemoveAssignmentButton assignment={assignment} /> : null}
  </article>;
}