import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTracker } from "@/lib/TrackerContext";
import { todayISO } from "@/lib/tracker";

const STATES = [
  { value: "available", label: "Available" },
  { value: "required_not_available", label: "Required, not available" },
  { value: "not_required", label: "Not required" },
];

export default function PortalDialog({ item, open, onOpenChange }) {
  const { update } = useTracker();
  const [state, setState] = useState("available");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !item) return;
    setState(item.state || "available");
    setNotes(item.notes || "");
  }, [open, item]);

  if (!item) return null;

  const save = async () => {
    setBusy(true);
    await update(
      "PortalRequirement",
      item.id,
      {
        state,
        notes,
        flagged_date: state === "required_not_available" ? item.flagged_date || todayISO() : "",
      },
      `${item.portal_name} set to ${state.replace(/_/g, " ")}`,
    );
    setBusy(false);
    toast.success("Portal updated.");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{item.portal_name}</DialogTitle>
          <DialogDescription>
            Required by {(item.required_by_payers || []).join(", ") || "no payers"}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Portal status</Label>
            <Select value={state} onValueChange={setState}>
              <SelectTrigger className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATES.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Notes</Label>
            <Textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Login shared, access requested, re-attestation date…"
              className="mt-1.5 min-h-[72px] text-xs"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="sm" onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save portal"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}