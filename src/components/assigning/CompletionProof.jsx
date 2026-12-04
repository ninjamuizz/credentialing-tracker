import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { base44 } from "@/api/base44Client";
import { completeAssignment } from "@/lib/assignment-fns";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

export default function CompletionProof({ assignment }) {
  const [file, setFile] = useState(null);
  const [notes, setNotes] = useState("");
  const queryClient = useQueryClient();
  const complete = useServerFn(completeAssignment);
  const mutation = useMutation({ mutationFn: async () => {
    if (!file || !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) throw new Error("Choose a PNG, JPG, WebP or GIF screenshot.");
    if (file.size > 10 * 1024 * 1024) throw new Error("The screenshot must be under 10 MB.");
    const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
    return complete({ data: { id: assignment.id, fileUri: file_uri, fileName: file.name, notes } });
  }, onSuccess: () => queryClient.invalidateQueries({ queryKey: ["assignments"] }) });
  return <form className="mt-3 space-y-2 border-t border-border pt-3" onSubmit={(event) => {event.preventDefault(); mutation.mutate();}}>
    <label className="block text-xs">Completion screenshot (stored privately)<Input className="mt-1" type="file" accept="image/png,image/jpeg,image/webp,image/gif" required onChange={(event) => setFile(event.target.files?.[0] || null)} /></label>
    <label className="block text-xs">Completion notes<Textarea className="mt-1" maxLength={2000} value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
    {mutation.error ? <p role="alert" className="text-xs text-destructive">{mutation.error.message}</p> : null}
    <Button size="sm" disabled={!file || mutation.isPending}>{mutation.isPending ? "Uploading and completing…" : "Mark as done with screenshot"}</Button>
  </form>;
}