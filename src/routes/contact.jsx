import { createFileRoute } from "@tanstack/react-router";
import { Clock, Mail } from "lucide-react";
import PublicChrome from "@/components/public/PublicChrome";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact · Credentialing Tracker" },
      {
        name: "description",
        content:
          "Get in touch with the Credentialing Tracker team about demos, onboarding a new practice, or support.",
      },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <PublicChrome>
      <div className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Contact us</h1>
        <p className="mt-4 text-base text-muted-foreground">
          Have a question about Credentialing Tracker, a demo, or onboarding a new practice? Reach
          out and our team will get back to you.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <a
            href="mailto:hello@yourcompany.com"
            className="card-surface flex items-start gap-3 p-5 transition-colors hover:border-primary/40"
          >
            <Mail className="mt-0.5 h-5 w-5 text-primary" aria-hidden="true" />
            <div>
              <div className="text-sm font-medium text-foreground">Email</div>
              <div className="text-sm text-muted-foreground">hello@yourcompany.com</div>
            </div>
          </a>
          <div className="card-surface flex items-start gap-3 p-5">
            <Clock className="mt-0.5 h-5 w-5 text-primary" aria-hidden="true" />
            <div>
              <div className="text-sm font-medium text-foreground">Support hours</div>
              <div className="text-sm text-muted-foreground">Monday to Friday, 9am to 6pm</div>
            </div>
          </div>
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          Replace the email above with your real contact address.
        </p>
      </div>
    </PublicChrome>
  );
}