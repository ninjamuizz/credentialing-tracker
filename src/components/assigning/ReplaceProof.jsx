import { useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { replaceAssignmentProof } from "@/lib/assignment-fns";
import { Button } from "@/components/ui/button";

const TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

export default function ReplaceProof({ assignment }) {
  const input = useRef(null);
  const queryClient = useQueryClient();
  const replace = useServerFn(replaceAssignmentProof);
  const mutation = useMutation({
    mutationFn: async (file) => {
      if (!TYPES.includes(file.type)) throw new Error("Choose a PNG, JPG, WebP or GIF screenshot.");
      if (file.size > 10 * 1024 * 1024) throw new Error("The screenshot must be under 10 MB.");
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      return replace({ data: { id: assignment.id, fileUri: file_uri, fileName: file.name } });
    },
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["assignments"] }); toast.success("Screenshot updated."); },
    onError: (error) => toast.error(error.message),
  });
  return <>
    <input ref={input} type="file" hidden accept={TYPES.join(",")} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) mutation.mutate(file); }} />
    <Button type="button" size="sm" variant="outline" className="mt-2" disabled={mutation.isPending} onClick={() => input.current?.click()}>
      <Pencil />{mutation.isPending ? "Uploading…" : "Edit screenshot"}
    </Button>
  </>;
}