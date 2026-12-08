import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { X } from "lucide-react";
import { toast } from "sonner";
import { removeApplicationRep } from "@/lib/assignment-fns";

export default function AssignedReps({ application, canEdit, onChanged }) {
  const remove = useServerFn(removeApplicationRep);
  const mutation = useMutation({
    mutationFn: (email) => remove({ data: { applicationId: application.id, email } }),
    onSuccess: () => { onChanged?.(); toast.success("Rep removed from this application."); },
    onError: (error) => toast.error(error.message),
  });
  const reps = application.assigned_rep_emails || [];
  return <div>
    <p className="mb-1.5 text-xs text-muted-foreground">Assigned reps</p>
    <div className="flex flex-wrap gap-1.5">
      {reps.map((email) => <span key={email} className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs">
        {email}
        {canEdit ? <button type="button" aria-label={`Remove ${email}`} disabled={mutation.isPending} onClick={() => mutation.mutate(email)} className="text-muted-foreground hover:text-primary"><X className="h-3 w-3" /></button> : null}
      </span>)}
      {!reps.length ? <span className="text-xs text-muted-foreground">No reps assigned yet.</span> : null}
    </div>
  </div>;
}