import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import StatusBadge from "@/components/shared/StatusBadge";
import FileUpload from "@/components/shared/FileUpload";
import Timeline from "@/components/shared/Timeline";
import ApplicationAttachments from "@/components/credentialing/ApplicationAttachments";
import ApplicationFollowups from "@/components/credentialing/ApplicationFollowups";
import ApplicationAssigning from "@/components/assigning/ApplicationAssigning";
import { useTracker } from "@/lib/TrackerContext";
import { useAppRole } from "@/lib/roles";
import { MEDICARE_FIRST_OPTIONS, PENDING_REASONS } from "@/lib/constants";
import {
  addDays,
  applicationStaleness,
  formatDate,
  formatDateTime,
  staleTone,
  submissionBlock,
  todayISO,
} from "@/lib/tracker";

const STATUS_OPTIONS = [
  { value: "not_started", label: "Not started" },
  { value: "submitted", label: "Submitted" },
  { value: "in_process", label: "In process" },
  { value: "pending", label: "Pending" },
  { value: "panel_closed", label: "Panel closed" },
  { value: "out_of_state", label: "Out of state" },
  { value: "approved", label: "Approved" },
  { value: "denied", label: "Denied" },
  { value: "withdrawn", label: "Withdrawn" },
  { value: "suspended", label: "Suspended" },
];

const EMPTY_FORM = {
  status: "not_started",
  pending_reason: "",
  pending_note: "",
  needs_medicare_first: "no",
  blocked_by_application: "",
  expected_duration_days: "",
  last_worked_date: "",
  submitted_date: "",
  submission_screenshot: "",
  submission_screenshot_name: "",
  payer_stated_processing_days: "",
  next_followup_date: "",
  reference_number: "",
  effective_date: "",
  payer_provider_id: "",
  override_reason: "",
  panel_closed_note: "",
  panel_closed_date: "",
  recheck_date: "",
};

export default function ApplicationDrawer({ application, open, onOpenChange }) {
  const data = useTracker();
  const role = useAppRole();
  const isManager = role === "admin" || role === "manager";
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !application) return;
    setErrors([]);
    setForm({
      ...EMPTY_FORM,
      ...Object.fromEntries(
        Object.keys(EMPTY_FORM).map((key) => [key, application[key] ?? EMPTY_FORM[key]]),
      ),
      status: application.status || "not_started",
    });
  }, [open, application]);

  const provider = data.providers.find((item) => item.id === application?.provider_id);
  const attachments = data.attachments.filter((item) => item.application_id === application?.id);
  const history = data.statusHistory
    .filter((item) => item.application_id === application?.id)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const blockingApps = data.applications.filter(
    (item) =>
      item.provider_id === application?.provider_id &&
      item.id !== application?.id &&
      ["Medicare", "Medicaid"].includes(item.line_of_business),
  );

  const block = useMemo(
    () => (application ? submissionBlock(application, data) : null),
    [application, data],
  );
  const staleness = application ? applicationStaleness(application) : null;

  if (!application) return null;

  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const validate = () => {
    const list = [];
    if (form.status === "submitted") {
      if (!form.submitted_date) list.push("Submission date is required.");
      if (!form.payer_stated_processing_days) list.push("How long the payer says it needs (days) is required.");
      if (!form.submission_screenshot) list.push("A screenshot of the submitted application is required.");
      if (block && !form.override_reason) list.push(`${block}. A manager override with a written reason is required.`);
      if (block && form.override_reason && !isManager) list.push("Only a manager can override a readiness block.");
    }
    if (form.status === "in_process") {
      if (!form.expected_duration_days) list.push("Expected time to complete (days) is required.");
      if (!form.last_worked_date) list.push("Last worked date is required.");
    }
    if (form.status === "pending") {
      if (!form.pending_reason) list.push("A pending reason is required.");
      if (!form.pending_note) list.push("A pending note is required.");
      if (!form.needs_medicare_first) list.push("Answer whether Medicare and/or Medicaid must be credentialed first.");
      if (["medicare", "medicaid", "both"].includes(form.needs_medicare_first) && !form.blocked_by_application) {
        list.push("Link the Medicare or Medicaid application this one depends on.");
      }
    }
    if (form.status === "approved") {
      if (!form.effective_date) list.push("Effective date is required.");
      if (!form.payer_provider_id) list.push("Payer provider ID is required.");
      if (!attachments.length && !form.override_reason) {
        list.push("Upload at least one attachment (contract or letter), or add a manager override reason.");
      }
    }
    if (form.status === "panel_closed") {
      if (!form.panel_closed_note) list.push("A panel closed note is required.");
      if (!form.panel_closed_date) list.push("Panel closed date is required.");
    }
    if (["denied", "withdrawn"].includes(form.status) && !form.pending_note) {
      list.push("Add a note explaining why the application was denied or withdrawn.");
    }
    return list;
  };

  const save = async () => {
    const list = validate();
    setErrors(list);
    if (list.length) return;
    setBusy(true);

    const patch = {
      ...form,
      expected_duration_days: form.expected_duration_days ? Number(form.expected_duration_days) : null,
      payer_stated_processing_days: form.payer_stated_processing_days
        ? Number(form.payer_stated_processing_days)
        : null,
    };
    if (form.status === "submitted" && form.submitted_date && form.payer_stated_processing_days) {
      patch.expected_decision_date = addDays(form.submitted_date, Number(form.payer_stated_processing_days));
      patch.billing_charged = true;
      patch.billing_month = form.submitted_date.slice(0, 7);
    }
    if (form.status === "approved" && !patch.effective_date) patch.effective_date = todayISO();

    await data.update(
      "Application",
      application.id,
      patch,
      `${application.payer_name}: ${application.status} → ${form.status}${
        form.pending_reason ? ` (${form.pending_reason})` : ""
      }`,
    );
    if (form.status !== application.status) {
      await data.recordStatusChange(
        application,
        form.status,
        form.pending_reason || form.override_reason || form.panel_closed_note || "",
        data.user?.full_name,
      );
    }
    setBusy(false);
    toast.success("Application saved.");
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-[600px] scrollbar-thin">
        <div className="sticky top-0 z-10 border-b border-border bg-card px-5 py-4">
          <SheetHeader className="space-y-1 text-left">
            <div className="flex flex-wrap items-center gap-2">
              <SheetTitle className="text-base">{application.payer_name}</SheetTitle>
              <StatusBadge status={application.status} />
              {staleness !== null && staleTone(staleness) === "red" ? (
                <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                  {staleness} days stale
                </span>
              ) : null}
            </div>
            <SheetDescription className="text-xs">
              {provider?.full_name} · {application.state} · {application.line_of_business} ·{" "}
              {(application.assigned_rep_emails || []).join(", ") || "Unassigned"}
            </SheetDescription>
          </SheetHeader>
        </div>

        <div className="space-y-5 px-5 py-4">
          <ApplicationAssigning application={application} />
          <section className="space-y-2 rounded-lg border border-border p-4">
            <h3 className="text-sm font-semibold">Sheet remarks & follow-up history</h3>
            <p className="whitespace-pre-wrap break-words text-xs">{application.remarks || "No remarks provided."}</p>
            <p className="whitespace-pre-wrap break-words text-xs">{application.followup_remarks || "No follow-up remarks provided."}</p>
          </section>
          {block ? (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <p className="text-[11px] text-red-800">{block}. Submission stays blocked until the provider is ready or a manager overrides with a reason.</p>
            </div>
          ) : null}

          {!isManager ? (
            <p className="rounded-lg border border-border bg-secondary/50 p-3 text-xs text-muted-foreground">
              View only. Admins and managers update this application.
            </p>
          ) : null}
          <section className={isManager ? "" : "hidden"}>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Status</h3>
            <Select value={form.status} onValueChange={(value) => set("status", value)}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="mt-3 space-y-3">
              {["submitted", "in_process", "approved"].includes(form.status) ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-[11px]">Submission date</Label>
                      <Input type="date" value={form.submitted_date || ""} onChange={(event) => set("submitted_date", event.target.value)} className="mt-1 h-9 text-xs" />
                    </div>
                    <div>
                      <Label className="text-[11px]">Payer processing days</Label>
                      <Input
                        type="number"
                        min="0"
                        value={form.payer_stated_processing_days || ""}
                        onChange={(event) => set("payer_stated_processing_days", event.target.value)}
                        className="mt-1 h-9 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-[11px]">Reference / ATN</Label>
                      <Input value={form.reference_number || ""} onChange={(event) => set("reference_number", event.target.value)} className="mt-1 h-9 text-xs" />
                    </div>
                    <div>
                      <Label className="text-[11px]">Next follow-up</Label>
                      <Input type="date" value={form.next_followup_date || ""} onChange={(event) => set("next_followup_date", event.target.value)} className="mt-1 h-9 text-xs" />
                    </div>
                  </div>
                  <div>
                    <Label className="text-[11px]">Screenshot of the submitted application</Label>
                    <div className="mt-1">
                      <FileUpload
                        value={form.submission_screenshot}
                        fileName={form.submission_screenshot_name}
                        onChange={({ file_url, file_name }) => {
                          set("submission_screenshot", file_url);
                          set("submission_screenshot_name", file_name);
                        }}
                        hint="Required before saving as Submitted · stored privately"
                        compact
                      />
                    </div>
                  </div>
                </>
              ) : null}

              {form.status === "in_process" ? (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-[11px]">Expected days to complete</Label>
                    <Input
                      type="number"
                      min="0"
                      value={form.expected_duration_days || ""}
                      onChange={(event) => set("expected_duration_days", event.target.value)}
                      className="mt-1 h-9 text-xs"
                    />
                  </div>
                  <div>
                    <Label className="text-[11px]">Last worked date</Label>
                    <Input type="date" value={form.last_worked_date || ""} onChange={(event) => set("last_worked_date", event.target.value)} className="mt-1 h-9 text-xs" />
                  </div>
                </div>
              ) : null}

              {form.status === "pending" ? (
                <div className="space-y-2">
                  <div>
                    <Label className="text-[11px]">Pending reason</Label>
                    <Select value={form.pending_reason || ""} onValueChange={(value) => set("pending_reason", value)}>
                      <SelectTrigger className="mt-1 h-9 text-xs">
                        <SelectValue placeholder="Select a reason" />
                      </SelectTrigger>
                      <SelectContent>
                        {PENDING_REASONS.map((reason) => (
                          <SelectItem key={reason} value={reason}>
                            {reason}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-[11px]">Pending note</Label>
                    <Textarea value={form.pending_note || ""} onChange={(event) => set("pending_note", event.target.value)} className="mt-1 min-h-[64px] text-xs" />
                  </div>
                  <div>
                    <Label className="text-[11px]">Does this need Medicare and/or Medicaid credentialed first?</Label>
                    <Select value={form.needs_medicare_first || "no"} onValueChange={(value) => set("needs_medicare_first", value)}>
                      <SelectTrigger className="mt-1 h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {MEDICARE_FIRST_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {["medicare", "medicaid", "both"].includes(form.needs_medicare_first) ? (
                    <div>
                      <Label className="text-[11px]">Blocking application</Label>
                      <Select value={form.blocked_by_application || ""} onValueChange={(value) => set("blocked_by_application", value)}>
                        <SelectTrigger className="mt-1 h-9 text-xs">
                          <SelectValue placeholder="Link the Medicare / Medicaid application" />
                        </SelectTrigger>
                        <SelectContent>
                          {blockingApps.map((item) => (
                            <SelectItem key={item.id} value={item.id}>
                              {item.payer_name} · {item.status.replace(/_/g, " ")}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {form.status === "approved" ? (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="text-[11px]">Effective date</Label>
                    <Input type="date" value={form.effective_date || ""} onChange={(event) => set("effective_date", event.target.value)} className="mt-1 h-9 text-xs" />
                  </div>
                  <div>
                    <Label className="text-[11px]">Payer provider ID</Label>
                    <Input value={form.payer_provider_id || ""} onChange={(event) => set("payer_provider_id", event.target.value)} className="mt-1 h-9 text-xs" />
                  </div>
                </div>
              ) : null}

              {form.status === "panel_closed" ? (
                <div className="space-y-2">
                  <div>
                    <Label className="text-[11px]">Panel closed note</Label>
                    <Textarea value={form.panel_closed_note || ""} onChange={(event) => set("panel_closed_note", event.target.value)} className="mt-1 min-h-[60px] text-xs" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-[11px]">Date closed</Label>
                      <Input type="date" value={form.panel_closed_date || ""} onChange={(event) => set("panel_closed_date", event.target.value)} className="mt-1 h-9 text-xs" />
                    </div>
                    <div>
                      <Label className="text-[11px]">Re-check date</Label>
                      <Input type="date" value={form.recheck_date || ""} onChange={(event) => set("recheck_date", event.target.value)} className="mt-1 h-9 text-xs" />
                    </div>
                  </div>
                </div>
              ) : null}

              {["denied", "withdrawn"].includes(form.status) ? (
                <div>
                  <Label className="text-[11px]">Reason</Label>
                  <Textarea value={form.pending_note || ""} onChange={(event) => set("pending_note", event.target.value)} className="mt-1 min-h-[60px] text-xs" />
                </div>
              ) : null}

              {isManager ? (
                <div>
                  <Label className="text-[11px]">Manager override reason</Label>
                  <Textarea
                    value={form.override_reason || ""}
                    onChange={(event) => set("override_reason", event.target.value)}
                    placeholder="Only when a rule must be bypassed"
                    className="mt-1 min-h-[56px] text-xs"
                  />
                </div>
              ) : null}
            </div>

            {errors.length ? (
              <ul className="mt-3 space-y-1 rounded-lg border border-red-200 bg-red-50 p-2.5">
                {errors.map((error) => (
                  <li key={error} className="text-[11px] text-red-800">
                    • {error}
                  </li>
                ))}
              </ul>
            ) : null}

            <Button size="sm" className="mt-3 w-full" onClick={save} disabled={busy}>
              {busy ? "Saving…" : "Save application"}
            </Button>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Attachments</h3>
            <ApplicationAttachments application={application} readOnly={!isManager} />
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Follow-up log</h3>
            <ApplicationFollowups application={application} readOnly={!isManager} />
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Status history</h3>
            <Timeline
              items={history.map((entry) => ({
                id: entry.id,
                title: `${entry.from_status ? `${entry.from_status.replace(/_/g, " ")} → ` : ""}${entry.to_status.replace(/_/g, " ")}`,
                date: entry.date,
                description: [entry.reason, entry.changed_by].filter(Boolean).join(" · "),
                tone: entry.to_status === "approved" ? "green" : entry.to_status === "denied" ? "red" : "blue",
              }))}
              emptyLabel="No status changes yet."
            />
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}