import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const ACTIONS = ["view", "create", "update", "delete", "status_change", "import", "sync", "request", "reveal", "unlock"];
const label = (value) => (value === "view" ? "Opened page" : value.replace(/_/g, " "));

export default function ActivityFilters({ value, onChange, people }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Select value={value.action || "all"} onValueChange={(next) => onChange({ ...value, action: next === "all" ? "" : next })}>
        <SelectTrigger className="h-9 w-[170px] text-xs capitalize"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All actions</SelectItem>
          {ACTIONS.map((action) => <SelectItem key={action} value={action} className="capitalize">{label(action)}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={value.person || "all"} onValueChange={(next) => onChange({ ...value, person: next === "all" ? "" : next })}>
        <SelectTrigger className="h-9 w-[230px] text-xs"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Everyone</SelectItem>
          {people.map((email) => <SelectItem key={email} value={email}>{email}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}