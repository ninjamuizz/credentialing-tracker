import { useState } from "react";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ChatComposer({ onSend, sending }) {
  const [text, setText] = useState("");
  const submit = (e) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    setText("");
    onSend(value);
  };
  return (
    <form onSubmit={submit} className="flex gap-2 border-t border-border p-4">
      <Input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Ask about your applications, for example: What is still pending?"
        maxLength={1000}
      />
      <Button type="submit" disabled={sending || !text.trim()}>
        {sending ? <Loader2 className="animate-spin" /> : <Send />}
        Send
      </Button>
    </form>
  );
}