import { useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import FileUpload from "@/components/shared/FileUpload";
import FileLink from "@/components/shared/FileLink";
import { useTracker } from "@/lib/TrackerContext";
import { ATTACHMENT_TYPES } from "@/lib/constants";

export default function ApplicationAttachments({ application, readOnly }) {
  const { create, attachments } = useTracker();
  const [type, setType] = useState("contract");
  const [file, setFile] = useState({ file_url: "", file_name: "" });
  const [busy, setBusy] = useState(false);

  const list = attachments.filter((attachment) => attachment.application_id === application.id);

  const add = async () => {
    if (!file.file_url) {
      toast.error("Upload a file first.");
      return;
    }
    setBusy(true);
    await create(
      "ApplicationAttachment",
      {
        application_id: application.id,
        type,
        file_url: file.file_url,
        file_name: file.file_name,
        notes: "",
      },
      `Attached ${type.replace(/_/g, " ")} to ${application.payer_name}`,
    );
    setFile({ file_url: "", file_name: "" });
    setBusy(false);
    toast.success("Attachment saved.");
  };

  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {list.map((attachment) => (
          <li key={attachment.id} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-foreground">{attachment.file_name || "File"}</p>
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{attachment.type.replace(/_/g, " ")}</p>
            </div>
            <FileLink fileUrl={attachment.file_url} fileName="Open" />
          </li>
        ))}
        {!list.length ? (
          <li className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-[11px] text-muted-foreground">
            No attachments yet. Contracts and letters are required for approval.
          </li>
        ) : null}
      </ul>

      {readOnly ? null : <>
      <div className="grid gap-2 sm:grid-cols-[160px_1fr]">
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="h-9 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ATTACHMENT_TYPES.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FileUpload value={file.file_url} fileName={file.file_name} onChange={setFile} compact hint="Contract, letter or screenshot · stored privately" />
      </div>
      <Button variant="outline" size="sm" className="w-full" onClick={add} disabled={busy}>
        <Plus className="mr-1.5 h-3.5 w-3.5" />
        {busy ? "Saving…" : "Add attachment"}
      </Button>
      </>}
    </div>
  );
}