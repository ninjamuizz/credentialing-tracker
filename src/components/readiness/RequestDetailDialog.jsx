import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BellRing, Check } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import FileUpload from "@/components/shared/FileUpload";
import FileLink from "@/components/shared/FileLink";
import StatusBadge from "@/components/shared/StatusBadge";
import { useTracker } from "@/lib/TrackerContext";
import { REQUEST_STATUSES } from "@/lib/constants";
import { addDays, formatDateTime, todayISO } from "@/lib/tracker";

export default function RequestDetailDialog({ request, open, onOpenChange }) {
  const { update, requests } = useTracker();
  const [status, setStatus] = useState("request_sent");
  const [reply, setReply] = useState("");
  const [replyFile, setReplyFile] = useState({ file_url: "", file_name: "" });
  const [nextDate, setNextDate] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !request) return;
    setStatus(request.status);
    setReply(request.provider_reply_text || "");
    setReplyFile({ file_url: "", file_name: "" });
    setNextDate(request.next_follow_up_date || addDays(todayISO(), 3));
  }, [open, request]);

  if (!request) return null;

  const save = async (nextStatus = status, extra = {}) => {
    setBusy(true);
    await update(
      "MissingRequest",
      request.id,
      {
        status: nextStatus,
        provider_reply_text: reply,
        reply_date: reply ? request.reply_date || todayISO() : request.reply_date || "",
        reply_files: replyFile.file_url
          ? [...(request.reply_files || []), replyFile.file_url]
          : request.reply_files || [],
        next_follow_up_date: nextDate,
        ...extra,
      },
      `Request "${request.target_label}" set to ${nextStatus.replace(/_/g, " ")}`,
    );

    if (nextStatus === "received" && request.target_type === "checklist" && request.target_id) {
      await update(
        "ChecklistItem",
        request.target_id,
        {
          state: "available",
          file_url: replyFile.file_url || undefined,
          file_name: replyFile.file_name || undefined,
          flagged_date: "",
        },
        `Received ${request.target_label}`,
      );
    }
    setBusy(false);
    toast.success("Request updated.");
    onOpenChange(false);
  };

  const sendReminder = async () => {
    await save(status === "no_response" ? "pending" : status, {
      follow_up_count: (request.follow_up_count || 0) + 1,
      last_follow_up_date: todayISO(),
    });
    toast.success("Reminder logged.");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{request.target_label}</DialogTitle>
          <DialogDescription>
            <span className="flex flex-wrap items-center gap-2">
              <StatusBadge status={request.status} />
              <span>Sent {formatDateTime(request.sent_date)}</span>
              <span>· {request.channel?.replace(/_/g, " ")}</span>
              {request.sent_by ? <span>· {request.sent_by}</span> : null}
            </span>
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg bg-secondary p-3">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Message sent</p>
            <p className="mt-1 whitespace-pre-line text-xs text-foreground">{request.message || "No message recorded"}</p>
            {request.request_screenshot ? (
              <div className="mt-2">
                <FileLink fileUrl={request.request_screenshot} fileName={request.request_screenshot_name || "Request screenshot"} />
              </div>
            ) : null}
          </div>

          <div>
            <Label className="text-xs">Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="mt-1.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REQUEST_STATUSES.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs">Provider reply</Label>
            <Textarea
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              placeholder="What the provider said"
              className="mt-1.5 min-h-[80px] text-xs"
            />
          </div>

          <div>
            <Label className="text-xs">Reply file</Label>
            <div className="mt-1.5">
              <FileUpload
                value={replyFile.file_url}
                fileName={replyFile.file_name}
                onChange={setReplyFile}
                hint="Document the provider sent back · stored privately"
                compact
              />
            </div>
          </div>

          <div>
            <Label className="text-xs">Next follow-up date</Label>
            <Input type="date" value={nextDate} onChange={(event) => setNextDate(event.target.value)} className="mt-1.5" />
          </div>

          <p className="text-[11px] text-muted-foreground">
            {request.follow_up_count || 0} follow-up(s) logged
            {request.last_follow_up_date ? ` · last ${formatDateTime(request.last_follow_up_date)}` : ""}
          </p>
        </div>

        <DialogFooter className="flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={sendReminder} disabled={busy}>
            <BellRing className="mr-1.5 h-3.5 w-3.5" />
            Send reminder
          </Button>
          <Button variant="outline" size="sm" onClick={() => save("received")} disabled={busy}>
            <Check className="mr-1.5 h-3.5 w-3.5" />
            Mark received
          </Button>
          <Button size="sm" onClick={() => save()} disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}