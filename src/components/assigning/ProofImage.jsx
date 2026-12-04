import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Image } from "@/components/ui/image";
import FileLink from "@/components/shared/FileLink";

export default function ProofImage({ uri, name }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    base44.integrations.Core.CreateFileSignedUrl({ file_uri: uri }).then((result) => { if (active) setUrl(result.signed_url); }, () => { if (active) setError("Use the link to open the screenshot."); });
    return () => { active = false; };
  }, [uri]);
  return <div className="mt-3 space-y-2">
    {url ? <Image src={url} alt={name || "Completion screenshot"} className="h-44 w-full rounded-md border border-border" fittingType="fit" /> : <p className="text-xs text-muted-foreground">{error || "Loading screenshot…"}</p>}
    <FileLink fileUrl={uri} fileName={name || "Open completion screenshot"} />
  </div>;
}