import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTracker } from "@/lib/TrackerContext";
import { OPEN_STATUSES } from "@/lib/tracker";

export default function NewApplicationDialog({ open, onOpenChange, defaultProviderId }) {
  const { providers, targets, applications, create } = useTracker();
  const [providerId, setProviderId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setProviderId(defaultProviderId || "");
    setTargetId("");
  }, [open, defaultProviderId]);

  const providerTargets = targets.filter((target) => target.provider_id === providerId);
  const target = providerTargets.find((item) => item.id === targetId);
  const duplicate = target
    ? applications.find(
        (app) =>
          app.provider_id === providerId &&
          app.payer_name === target.payer_name &&
          app.state === target.state &&
          OPEN_STATUSES.includes(app.status),
      )
    : null;

  const createApplication = async () => {
    if (!target) {
      toast.error("Choose an insurance first.");
      return;
    }
    if (duplicate) {
      toast.error("An open application already exists for this provider, payer and state.");
      return;
    }
    setBusy(true);
    await create(
      "Application",
      {
        provider_id: providerId,
        payer_id: target.payer_id,
        payer_name: target.payer_name,
        state: target.state,
        line_of_business: target.line_of_business,
        status: "not_started",
        assigned_rep: providers.find((provider) => provider.id === providerId)?.assigned_rep || "",
      },
      `Created application for ${target.payer_name}`,
    );
    setBusy(false);
    toast.success("Application created. Open it to record progress.");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>New application</DialogTitle>
          <DialogDescription>One row per payer, state and line of business.</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label className="text-xs">Provider</Label>
            <Select value={providerId} onValueChange={(value) => { setProviderId(value); setTargetId(""); }}>
              <SelectTrigger className="mt-1.5">
                <SelectValue placeholder="Select a provider" />
              </SelectTrigger>
              <SelectContent>
                {providers.map((provider) => (
                  <SelectItem key={provider.id} value={provider.id}>
                    {provider.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs">Insurance</Label>
            <Select value={targetId} onValueChange={setTargetId}>
              <SelectTrigger className="mt-1.5">
                <SelectValue placeholder={providerId ? "Select an insurance" : "Select a provider first"} />
              </SelectTrigger>
              <SelectContent>
                {providerTargets.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.payer_name} · {item.state} · {item.line_of_business}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {providerId && !providerTargets.length ? (
              <p className="mt-1 text-[11px] text-muted-foreground">
                No insurances selected for this provider yet. Sync from LinxMD or add targets on import.
              </p>
            ) : null}
          </div>

          {duplicate ? (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <p className="text-[11px] text-amber-800">
                An open application already exists for this provider, payer and state.
              </p>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="sm" onClick={createApplication} disabled={busy || !target || Boolean(duplicate)}>
            {busy ? "Creating…" : "Create application"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}