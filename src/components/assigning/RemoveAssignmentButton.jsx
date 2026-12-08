import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteAssignment } from "@/lib/assignment-fns";

export default function RemoveAssignmentButton({ assignment }) {
  const queryClient = useQueryClient();
  const remove = useServerFn(deleteAssignment);
  const mutation = useMutation({
    mutationFn: () => remove({ data: { id: assignment.id } }),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["assignments"] }); toast.success("Task removed."); },
    onError: (error) => toast.error(error.message),
  });
  return <Button type="button" variant="outline" size="sm" className="mt-3 h-7 text-xs" disabled={mutation.isPending}
    onClick={() => window.confirm(`Remove this task for ${assignment.assignee_name}?`) && mutation.mutate()}>
    {mutation.isPending ? "Removing…" : "Remove task"}
  </Button>;
}