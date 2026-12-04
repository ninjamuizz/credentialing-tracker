import { createFileRoute } from "@tanstack/react-router";
import PageHeader from "@/components/shared/PageHeader";
import SectionCard from "@/components/shared/SectionCard";
import AssignmentList from "@/components/assigning/AssignmentList";
export const Route = createFileRoute("/_authed/assigning")({
  head: () => ({ meta: [{ title: "Assigning · Credentialing Tracker" }] }), component: AssigningPage,
});
function AssigningPage() {
  return <div className="space-y-4"><PageHeader title="Assigning" description="Admins assign individual applications to registered app emails. Assignments are private to admins, the assigning person and the assignee. Track assignment times and screenshot proof here." /><SectionCard title="Assignments"><AssignmentList /></SectionCard></div>;
}