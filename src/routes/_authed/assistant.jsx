import { useEffect, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Loader2, RotateCcw } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import MessageBubble from "@/components/assistant/MessageBubble";
import ChatComposer from "@/components/assistant/ChatComposer";
import SuggestedQuestions from "@/components/assistant/SuggestedQuestions";
import useAgentChat from "@/hooks/useAgentChat";
import { requireManagerPage } from "@/lib/route-guards";

export const Route = createFileRoute("/_authed/assistant")({
  beforeLoad: requireManagerPage,
  head: () => ({ meta: [{ title: "Application assistant · Credentialing Tracker" }] }),
  component: AssistantPage,
});

function AssistantPage() {
  const { messages, loading, sending, send, reset } = useAgentChat();
  const endRef = useRef(null);
  const thinking = sending || messages[messages.length - 1]?.role === "user";

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, thinking]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Application assistant"
        description="Ask where your payer applications stand and what changed recently."
        actions={
          messages.length ? (
            <Button variant="outline" size="sm" onClick={reset}>
              <RotateCcw /> New chat
            </Button>
          ) : null
        }
      />
      <section className="card-surface flex h-[calc(100vh-14rem)] min-h-[420px] flex-col">
        <div className="flex-1 space-y-3 overflow-y-auto p-4 scrollbar-thin">
          {loading ? (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading conversation
            </div>
          ) : messages.length ? (
            messages.map((m, i) => <MessageBubble key={i} message={m} />)
          ) : (
            <SuggestedQuestions onPick={send} />
          )}
          {thinking ? (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" /> Checking your applications
            </p>
          ) : null}
          <div ref={endRef} />
        </div>
        <ChatComposer onSend={send} sending={sending} />
      </section>
    </div>
  );
}