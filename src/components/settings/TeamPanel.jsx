import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ShieldAlert } from "lucide-react";
import { base44 } from "@/api/base44Client";
import SectionCard from "@/components/shared/SectionCard";
import DataTable from "@/components/shared/DataTable";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTracker } from "@/lib/TrackerContext";
import { useAppRole } from "@/lib/roles";
import { useServerFn } from "@tanstack/react-start";
import { setTeamPractice, setTeamRole } from "@/lib/team-fns";

const ROLES = [
  { value: "admin", label: "Admin" },
  { value: "manager", label: "Manager" },
  { value: "rep", label: "Rep" },
  { value: "viewer", label: "Viewer" },
  { value: "client", label: "Client" },
];

export default function TeamPanel() {
  const data = useTracker();
  const role = useAppRole();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    base44.entities.User.list()
      .then((result) => {
        if (!active) return;
        setUsers(Array.isArray(result) ? result : result?.items ?? []);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("Only an app admin can view and change team roles.");
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const setRole = useServerFn(setTeamRole);
  const setPractice = useServerFn(setTeamPractice);
  const changeRole = async (user, appRole) => {
    try {
      await setRole({ data: { userId: user.id, appRole } });
      setUsers((current) => current.map((item) => (item.id === user.id ? { ...item, app_role: appRole } : item)));
      toast.success(`${user.full_name || user.email} is now ${appRole}.`);
    } catch {
      toast.error("Could not update that user.");
    }
  };

  const changePractice = async (user, practiceId) => {
    try {
      await setPractice({ data: { userId: user.id, practiceId: practiceId === "none" ? "" : practiceId } });
      setUsers((current) =>
        current.map((item) => (item.id === user.id ? { ...item, practice_id: practiceId === "none" ? "" : practiceId } : item)),
      );
      toast.success("Practice access updated.");
    } catch {
      toast.error("Could not update that user.");
    }
  };

  return (
    <SectionCard title="Team and roles" description="Admin, Manager, Rep, Viewer, Client (read-only, own practice only)">
      {error ? (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </div>
      ) : (
        <DataTable
          compact
          className="rounded-lg"
          columns={[
            {
              key: "name",
              header: "Person",
              render: (row) => (
                <div>
                  <p className="text-[13px] font-medium text-foreground">{row.full_name || row.email}</p>
                  <p className="text-[11px] text-muted-foreground">{row.email}</p>
                </div>
              ),
            },
            {
              key: "role",
              header: "Credentialing role",
              render: (row) => (
                <Select value={row.app_role || (row.role === "admin" ? "admin" : "rep")} onValueChange={(value) => changeRole(row, value)}>
                  <SelectTrigger className="h-8 w-[130px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ),
            },
            {
              key: "practice",
              header: "Client practice",
              render: (row) => (
                <Select value={row.practice_id || "none"} onValueChange={(value) => changePractice(row, value)}>
                  <SelectTrigger className="h-8 w-[190px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No practice</SelectItem>
                    {data.practices.map((practice) => (
                      <SelectItem key={practice.id} value={practice.id}>
                        {practice.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ),
            },
          ]}
          rows={loading ? [] : users}
          empty={<p className="px-4 py-6 text-center text-xs text-muted-foreground">{loading ? "Loading team…" : "No users yet."}</p>}
        />
      )}
      <p className="mt-3 text-[11px] text-muted-foreground">
        Invite people from the dashboard App Users page, then set their role here. Admin can see and change all data.
        {role !== "admin" ? " Sign in as an admin to edit these fields." : ""}
      </p>
    </SectionCard>
  );
}