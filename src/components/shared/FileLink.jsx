import { useState } from "react";
import { FileText, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";

export default function FileLink({ fileUrl, fileName, className }) {
  const [busy, setBusy] = useState(false);

  const open = async () => {
    if (!fileUrl) return;
    if (fileUrl.startsWith("http")) {
      window.open(fileUrl, "_blank", "noopener,noreferrer");
      return;
    }
    setBusy(true);
    try {
      const result = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: fileUrl });
      window.open(result.signed_url, "_blank", "noopener,noreferrer");
    } finally {
      setBusy(false);
    }
  };

  if (!fileUrl) {
    return <span className={cn("text-xs text-muted-foreground", className)}>{fileName || "No file"}</span>;
  }

  return (
    <button
      type="button"
      onClick={open}
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-colors hover:text-primary/80 hover:underline",
        className,
      )}
    >
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
      {fileName || "Open file"}
    </button>
  );
}