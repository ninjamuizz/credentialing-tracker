import { useState } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import AssignmentForm from "@/components/assigning/AssignmentForm";
import { useTracker } from "@/lib/TrackerContext";

export default function AssignFixButton({ app, providerName, blocker }) {
  const [open, setOpen] = useState(false);
  const { refreshEntity } = useTracker();
  const notes = app.remarks || app.followup_remarks || "";
  const instructions = `Fix needed: ${blocker.label}.${notes ? ` Latest remarks: ${notes.slice(-1500)}` : ""}`;
  return (
    <>
      <Button variant="outline" size="sm" className="h-7 px-2 text-[11px]" onClick={() => setOpen(true)}>
        <UserPlus /> Assign
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Assign this fix</DialogTitle>
            <DialogDescription>{providerName} · {app.payer_name}</DialogDescription>
          </DialogHeader>
          <AssignmentForm applicationId={app.id} defaultInstructions={instructions}
            onAssigned={() => { setOpen(false); refreshEntity("Application"); }} />
        </DialogContent>
      </Dialog>
    </>
  );
}