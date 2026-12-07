import { MessageCircleQuestion } from "lucide-react";

const QUESTIONS = [
  "Give me a summary of all my applications",
  "Which applications are still pending and why?",
  "What changed in my applications recently?",
  "When is my next follow-up date?",
];

export default function SuggestedQuestions({ onPick }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-accent text-primary">
        <MessageCircleQuestion className="h-5 w-5" />
      </span>
      <p className="text-sm font-medium">Ask about your application progress</p>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground">
        Get the current status of each insurance application and its latest updates.
      </p>
      <div className="mt-5 grid w-full max-w-lg gap-2 sm:grid-cols-2">
        {QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => onPick(q)}
            className="rounded-lg border border-border bg-card px-3 py-2 text-left text-xs text-foreground transition-colors hover:border-primary/40 hover:bg-accent"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}