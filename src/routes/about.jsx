import { createFileRoute } from "@tanstack/react-router";
import PublicChrome from "@/components/public/PublicChrome";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About · Credentialing Tracker" },
      {
        name: "description",
        content:
          "Credentialing Tracker is a shared workspace for managing healthcare provider credentialing and payer enrollment from intake to approval.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <PublicChrome>
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          About Credentialing Tracker
        </h1>
        <div className="mt-6 space-y-4 text-base leading-relaxed text-muted-foreground">
          <p>
            Credentialing Tracker is a dedicated platform for managing healthcare provider
            credentialing and payer enrollment from start to finish. It brings provider readiness,
            document checklists, portal credentials, insurance applications, follow-ups and
            reporting into one shared workspace, so a credentialing team always knows exactly where
            each provider stands and what is blocking them.
          </p>
          <p>
            It is built for credentialing specialists, enrollment reps, practice managers and billing
            companies who coordinate large numbers of providers across many payers and states.
            Instead of chasing status through spreadsheets and email, the team works from a single
            live dashboard that flags missing documents, overdue follow-ups, expiring items and
            applications that need attention, with a clear path from intake to approval for every
            payer.
          </p>
          <p>
            Credentialing Tracker is built and maintained by our credentialing operations team.
            Replace this line with your company's story and contact details, or visit the Contact
            page to get in touch.
          </p>
        </div>
      </div>
    </PublicChrome>
  );
}