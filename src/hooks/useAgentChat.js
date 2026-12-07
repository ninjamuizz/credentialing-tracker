import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

const AGENT = "application_status_assistant";

export default function useAgentChat() {
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    base44.agents.listConversations({ agent_name: AGENT }).then(async (list) => {
      const latest = list?.[0];
      if (latest) {
        const full = await base44.agents.getConversation(latest.id);
        setConversation(full);
        setMessages(full.messages || []);
      }
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!conversation?.id) return undefined;
    return base44.agents.subscribeToConversation(conversation.id, (data) => setMessages(data.messages || []));
  }, [conversation?.id]);

  const send = async (content) => {
    setSending(true);
    let conv = conversation;
    if (!conv) {
      conv = await base44.agents.createConversation({ agent_name: AGENT, metadata: { name: "Application status" } });
      setConversation(conv);
    }
    setMessages((prev) => [...prev, { role: "user", content }]);
    await base44.agents.addMessage(conv, { role: "user", content });
    setSending(false);
  };

  const reset = () => {
    setConversation(null);
    setMessages([]);
  };

  return { messages, loading, sending, send, reset };
}