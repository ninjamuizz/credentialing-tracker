import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { assignApplication } from "@/lib/assignment-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export default function AssignmentForm({ applicationId, onAssigned }) {
  const [name, setName] = useState("Naba");
  const [email, setEmail] = useState("");
  const [instructions, setInstructions] = useState("");
  const queryClient = useQueryClient();
  const assign = useServerFn(assignApplication);
  const mutation = useMutation({ mutationFn: () => assign({ data: { applicationId, name, email, instructions } }), onSuccess: async () => {
    await queryClient.invalidateQueries({ queryKey: ["assignments"] });
    setEmail(""); setInstructions(""); onAssigned?.(); toast.success("Application assigned. The assignee has an in-app notification.");
  }});
  return <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); mutation.mutate(); }}>
    <label className="block text-xs">Assign to<select className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3" value={name} onChange={(event) => setName(event.target.value)}>{["Naba", "Umair Kyani", "Laraib Arshad"].map((person) => <option key={person}>{person}</option>)}</select></label>
    <label className="block text-xs">Assignee’s login email<Input className="mt-1" type="email" required maxLength={200} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Enter their registered app email" /></label>
    <label className="block text-xs">Instructions<Textarea className="mt-1" maxLength={2000} value={instructions} onChange={(event) => setInstructions(event.target.value)} /></label>
    <p className="text-xs text-muted-foreground">Use an existing app user’s email. The assignment records who assigned it and when. Completing work does not change payer approval status.</p>
    {mutation.error ? <p role="alert" className="text-xs text-destructive">{mutation.error.message}</p> : null}
    <Button size="sm" disabled={mutation.isPending}>{mutation.isPending ? "Assigning…" : "Assign application"}</Button>
  </form>;
}