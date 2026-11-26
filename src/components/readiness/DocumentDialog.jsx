import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import FileUpload from "@/components/shared/FileUpload";
import { useTracker } from "@/lib/TrackerContext";
import { useAppRole } from "@/lib/roles";
import { todayISO } from "@/lib/tracker";

export default function DocumentDialog({ item, open, onOpenChange }) {
  const { update } = useTracker();
  const role = useAppRole();
  const canOverride = role === "admin" || role === "manager";
  const [file, setFile] = useState({ file_url: "", file_name: "" });
  const [expires, setExpires] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFile({ file_url: item?.file_url || "", file_name: item?.file_name || "" });
    setExpires(item?.expires_on || "");
    setReason(item?.not_applicable_reason || "");
  }, [open, item]);

  if (!item) return null;

  const markAvailable = async () => {
    if (!file.file_url) {
      toast.error("Upload the document first.");
      return;
    }
    setBusy(true);
    await update(
      "ChecklistItem",
      item.id,
      { state: "available", file_url: file.file_url, file_name: file.file_name, expires_on: expires || "" },
      `${item.label} marked available`,
    );
    setBusy(false);
    toast.success(`${item.label} marked available.`);
    onOpenChange(false);
  };

  const markNotApplicable = async () => {
    if (!reason.trim()) {
      toast.error("A reason is required to mark an item not applicable.");
      return;
    }
    setBusy(true);
    await update(
      "ChecklistItem",
      item.id,
      {
        state: "not_applicable",
        not_applicable_reason: reason,
        required_by_payers: [],
        flagged_date: "",
      },
      `${item.label} marked not applicable — ${reason}`,
    );
    setBusy(false);
    toast.success("Item marked not applicable.");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{item.label}</DialogTitle>
          <DialogDescription>
            {item.category || "Document"} · required by {(item.required_by_payers || []).join(", ") || "no payers"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label className="text-xs">Document file</Label>
            <div className="mt-1.5">
              <FileUpload
                value={file.file_url}
                fileName={file.file_name}
                onChange={setFile}
                hint="PDF or image · stored privately"
              />
            </div>
          </div>
          <div>
            <Label className="text-xs">Expires on (optional)</Label>
            <Input type="date" value={expires} onChange={(event) => setExpires(event.target.value)} className="mt-1.5" />
            <p className="mt-1 text-[11px] text-muted-foreground">
              Licences, DEA, malpractice and CAQH feed the 90/60/30/7 day expiry alerts.
            </p>
          </div>

          {canOverride ? (
            <div className="rounded-lg border border-border bg-secondary/60 p-3">
              <Label className="text-xs">Mark not applicable</Label>
              <Textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Why is this item not needed for this provider?"
                className="mt-1.5 min-h-[64px] text-xs"
              />
              <Button variant="outline" size="sm" className="mt-2" onClick={markNotApplicable} disabled={busy}>
                Save as not applicable
              </Button>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="sm" onClick={markAvailable} disabled={busy}>
            {busy ? "Saving…" : "Mark available"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}