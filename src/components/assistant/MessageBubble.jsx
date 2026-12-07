import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";
import ToolCallChip from "@/components/assistant/ToolCallChip";

const MD = {
  p: (props) => <p className="mb-2 last:mb-0" {...props} />,
  ul: (props) => <ul className="mb-2 list-disc space-y-1 pl-5" {...props} />,
  ol: (props) => <ol className="mb-2 list-decimal space-y-1 pl-5" {...props} />,
  strong: (props) => <strong className="font-semibold text-foreground" {...props} />,
  table: (props) => (
    <div className="mb-2 overflow-x-auto">
      <table className="w-full border-collapse text-xs" {...props} />
    </div>
  ),
  th: (props) => <th className="border-b border-border px-2 py-1 text-left font-semibold" {...props} />,
  td: (props) => <td className="border-b border-border px-2 py-1" {...props} />,
};

export default function MessageBubble({ message }) {
  const isUser = message.role === "user";
  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm",
          isUser ? "bg-primary text-primary-foreground" : "border border-border bg-card text-foreground",
        )}
      >
        {message.content ? (
          isUser ? <p className="whitespace-pre-wrap">{message.content}</p> : <ReactMarkdown components={MD}>{message.content}</ReactMarkdown>
        ) : null}
        {message.tool_calls?.map((call, i) => <ToolCallChip key={i} toolCall={call} />)}
      </div>
    </div>
  );
}