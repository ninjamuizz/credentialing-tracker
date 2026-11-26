import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Copy } from "lucide-react";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import FileUpload from "@/components/shared/FileUpload";
import { useTracker } from "@/lib/TrackerContext";
import { CHANNELS, REQUEST_MESSAGE_TEMPLATE } from "@/lib/constants";
import { addDays } from "@/lib/tracker";

export default function MissingRequestDialog({ provider, items = [], open, onOpenChange, defaultTargetId }) {
  const { create, update, user } = useTracker();
  const [selected, setSelected] = useState([]);
  const [channel, setChannel] = useState("email");
  const [sentBy, setSentBy] = useState("");
  const [message, setMessage] = useState("");
  const [screenshot, setScreenshot] = useState({ file_url: "", file_name: "" });
  const [nextDate, setNextDate] = useState(addDays(new Date().toISOString().slice(0, 10), 3));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSelected(defaultTargetId ? [defaultTargetId] : items.map((item) => item.id));
    setSentBy(user?.full_name || "");
    setChannel("email");
    setScreenshot({ file_url: "", file_name: "" });
    setNextDate(addDays(new Date().toISOString().slice(0, 10), 3));
  }, [open, defaultTargetId, items, user]);

  const selectedItems = useMemo(() => items.filter((item) => selected.includes(item.id)), [items, selected]);

  useEffect(() => {
    if (!open) return;
    setMessage(REQUEST_MESSAGE_TEMPLATE(provider?.full_name, selectedItems.map((item) => item.label), sentBy));
  }, [open, selectedItems, provider, sentBy]);

  const toggle = (id) => {
    setSelected((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]));
  };

  const copy = async () => {
    await navigator.clipboard.writeText(message);
    toast.success("Message copied. Paste it into email, WhatsApp or SMS.");
  };

  const send = async () => {
    if (!selectedItems.length) {
      toast.error("Select at least one item to request.");
      return;
    }
    setBusy(true);
    const now = new Date().toISOString();
    for (const item of selectedItems) {
      await create(
        "MissingRequest",
        {
          provider_id: provider.id,
          target_type: item.type,
          target_id: item.id,
          target_label: item.label,
          status: "request_sent",
          sent_date: now,
          channel,
          sent_by: sentBy,
          message,
          request_screenshot: screenshot.file_url,
          request_screenshot_name: screenshot.file_name,
          follow_up_count: 0,
          next_follow_up_date: nextDate,
        },
        `Requested ${item.label} from ${provider.full_name}`,
      );
      if (item.type === "checklist" && !item.flagged_date) {
        await update("ChecklistItem", item.id, { flagged_date: now.slice(0, 10) });
      }
    }
    setBusy(false);
    toast.success(`Request sent for ${selectedItems.length} item(s).`);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Request from {provider?.full_name}</DialogTitle>
          <DialogDescription>
            One combined request for the selected items. Attach a screenshot of what you sent.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label className="text-xs">Missing items</Label>
            <ul className="mt-1.5 space-y-1.5">
              {items.map((item) => (
                <li key={item.id}>
                  <label className="flex cursor-pointer items-center gap-2 rounded-md border border-border px-2.5 py-2 text-xs hover:bg-secondary">
                    <Checkbox checked={selected.includes(item.id)} onCheckedChange={() => toggle(item.id)} />
                    <span className="text-foreground">{item.label}</span>
                    <span className="ml-auto text-[10px] uppercase tracking-wide text-muted-foreground">
                      {item.type === "portal" ? "Portal" : "Document"}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Channel</Label>
              <Select value={channel} onValueChange={setChannel}>
                <SelectTrigger className="mt-1.5">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHANNELS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Sent by</Label>
              <Input value={sentBy} onChange={(event) => setSentBy(event.target.value)} className="mt-1.5" />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <Label className="text-xs">Message</Label>
              <Button variant="ghost" size="sm" className="h-7 text-[11px]" onClick={copy}>
                <Copy className="mr-1 h-3 w-3" />
                Copy
              </Button>
            </div>
            <Textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              className="mt-1.5 min-h-[120px] text-xs"
            />
          </div>

          <div>
            <Label className="text-xs">Screenshot of the request sent</Label>
            <div className="mt-1.5">
              <FileUpload
                value={screenshot.file_url}
                fileName={screenshot.file_name}
                onChange={setScreenshot}
                hint="Drag, drop or paste a screenshot · stored privately"
                compact
              />
            </div>
          </div>

          <div>
            <Label className="text-xs">Next follow-up date</Label>
            <Input type="date" value={nextDate} onChange={(event) => setNextDate(event.target.value)} className="mt-1.5" />
            <p className="mt-1 text-[11px] text-muted-foreground">
              If there is no reply by this date the request becomes No response and raises a high-priority alert.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="sm" onClick={send} disabled={busy}>
            {busy ? "Sending…" : "Log request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}