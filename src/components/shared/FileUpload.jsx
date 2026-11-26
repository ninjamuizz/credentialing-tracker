import { useRef, useState } from "react";
import { Loader2, Paperclip, UploadCloud, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";

export default function FileUpload({ value, fileName, onChange, hint, accept = "image/*,application/pdf", compact }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const result = await base44.integrations.Core.UploadPrivateFile({ file });
      onChange({ file_url: result.file_uri, file_name: file.name });
    } catch {
      setError("Upload failed. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const handlePaste = (event) => {
    const items = Array.from(event.clipboardData?.items || []);
    const image = items.find((item) => item.type.startsWith("image/"));
    const file = image?.getAsFile();
    if (file) {
      event.preventDefault();
      upload(file);
    }
  };

  if (value && fileName) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-secondary px-3 py-2">
        <span className="flex min-w-0 items-center gap-2 text-xs text-foreground">
          <Paperclip className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          <span className="truncate">{fileName}</span>
        </span>
        <button
          type="button"
          onClick={() => onChange({ file_url: "", file_name: "" })}
          className="text-muted-foreground transition-colors hover:text-primary"
          aria-label="Remove file"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onPaste={handlePaste}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") inputRef.current?.click();
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          upload(event.dataTransfer.files?.[0]);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-border bg-secondary/60 text-center transition-colors hover:border-primary/40 hover:bg-accent/40",
          compact ? "px-3 py-3" : "px-4 py-5",
          dragging && "border-primary bg-accent/60",
        )}
      >
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
        ) : (
          <UploadCloud className="h-4 w-4 text-muted-foreground" />
        )}
        <p className="mt-1.5 text-[11px] font-medium text-foreground">
          {busy ? "Uploading…" : "Drop a file, click to browse, or paste a screenshot"}
        </p>
        {hint ? <p className="mt-0.5 text-[10px] text-muted-foreground">{hint}</p> : null}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) => upload(event.target.files?.[0])}
      />
      {error ? <p className="mt-1 text-[11px] text-primary">{error}</p> : null}
    </div>
  );
}