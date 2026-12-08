import { useState } from "react";
import { toast } from "sonner";
import { Lock, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTracker } from "@/lib/TrackerContext";
import { FOLLOWUP_METHODS } from "@/lib/constants";
import { addDays, formatDate, todayISO } from "@/lib/tracker";

export default function ApplicationFollowups({ application, readOnly }) {
  const { create, update, followups, user } = useTracker();
  const [form, setForm] = useState({
    date: todayISO(),
    method: "phone",
    contact_person: "",
    call_reference: "",
    summary: "",
    outcome: "no_change",
    next_step: "",
    next_date: addDays(todayISO(), 7),
  });
  const [busy, setBusy] = useState(false);

  const list = followups
    .filter((followup) => followup.application_id === application.id)
    .sort((a, b) => (a.date < b.date ? 1 : -1));

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const save = async () => {
    if (!form.summary.trim()) {
      toast.error("Add a short summary of the conversation.");
      return;
    }
    setBusy(true);
    await create(
      "Followup",
      {
        application_id: application.id,
        provider_id: application.provider_id,
        date: form.date,
        method: form.method,
        contact_person: form.contact_person,
        call_reference: form.call_reference,
        summary: form.summary,
        outcome: form.outcome,
        next_step: form.next_step,
        author: user?.full_name || user?.email || "",
      },
      `Follow-up logged for ${application.payer_name}`,
    );
    await update(
      "Application",
      application.id,
      {
        last_followup_date: form.date,
        next_followup_date: form.next_date,
        last_worked_date: form.date,
      },
      `Follow-up dates updated for ${application.payer_name}`,
    );
    setForm((current) => ({ ...current, summary: "", next_step: "", contact_person: "", call_reference: "" }));
    setBusy(false);
    toast.success("Follow-up logged. It cannot be edited afterwards.");
  };

  return (
    <div className="space-y-4">
      <div className={readOnly ? "hidden" : "rounded-lg border border-border bg-secondary/50 p-3"}>
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <Label className="text-[11px]">Date</Label>
            <Input type="date" value={form.date} onChange={(event) => set("date", event.target.value)} className="mt-1 h-9 text-xs" />
          </div>
          <div>
            <Label className="text-[11px]">Method</Label>
            <Select value={form.method} onValueChange={(value) => set("method", value)}>
              <SelectTrigger className="mt-1 h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FOLLOWUP_METHODS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[11px]">Who we spoke with</Label>
            <Input value={form.contact_person} onChange={(event) => set("contact_person", event.target.value)} className="mt-1 h-9 text-xs" />
          </div>
          <div>
            <Label className="text-[11px]">Call reference</Label>
            <Input value={form.call_reference} onChange={(event) => set("call_reference", event.target.value)} className="mt-1 h-9 text-xs" />
          </div>
          <div className="sm:col-span-2">
            <Label className="text-[11px]">Summary</Label>
            <Textarea value={form.summary} onChange={(event) => set("summary", event.target.value)} className="mt-1 min-h-[64px] text-xs" />
          </div>
          <div>
            <Label className="text-[11px]">Outcome</Label>
            <Select value={form.outcome} onValueChange={(value) => set("outcome", value)}>
              <SelectTrigger className="mt-1 h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="no_change">No change</SelectItem>
                <SelectItem value="progress">Progress</SelectItem>
                <SelectItem value="info_requested">Info requested</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="denied">Denied</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[11px]">Next follow-up</Label>
            <Input type="date" value={form.next_date} onChange={(event) => set("next_date", event.target.value)} className="mt-1 h-9 text-xs" />
          </div>
          <div className="sm:col-span-2">
            <Label className="text-[11px]">Next step</Label>
            <Input value={form.next_step} onChange={(event) => set("next_step", event.target.value)} className="mt-1 h-9 text-xs" />
          </div>
        </div>
        <Button size="sm" className="mt-2 w-full" onClick={save} disabled={busy}>
          <Plus className="mr-1.5 h-3.5 w-3.5" />
          {busy ? "Saving…" : "Log follow-up"}
        </Button>
      </div>

      <ul className="space-y-2">
        {list.map((followup) => (
          <li key={followup.id} className="rounded-lg border border-border px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-foreground">
                {formatDate(followup.date)} · {followup.method?.replace(/_/g, " ")}
              </p>
              <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <Lock className="h-3 w-3" />
                locked
              </span>
            </div>
            <p className="mt-1 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-muted-foreground">{followup.summary}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {followup.contact_person ? `${followup.contact_person} · ` : ""}
              {followup.call_reference ? `Ref ${followup.call_reference} · ` : ""}
              {followup.outcome?.replace(/_/g, " ")}
            </p>
            {followup.next_step ? <p className="mt-1 text-[11px] text-foreground">Next: {followup.next_step}</p> : null}
          </li>
        ))}
        {!list.length ? (
          <li className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-[11px] text-muted-foreground">
            No follow-ups yet.
          </li>
        ) : null}
      </ul>
    </div>
  );
}