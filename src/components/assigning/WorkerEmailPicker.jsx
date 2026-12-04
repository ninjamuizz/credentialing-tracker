import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const firstWord = (text = "") => text.trim().split(/\s+/)[0].toLowerCase();

export default function WorkerEmailPicker({ workerName, email, onChange }) {
  const users = useQuery({ queryKey: ["app-users"], queryFn: () => base44.entities.User.list() });
  const [invite, setInvite] = useState("");
  const [inviting, setInviting] = useState(false);
  const list = users.data || [];

  useEffect(() => {
    const match = list.find((user) => firstWord(user.full_name) === firstWord(workerName));
    onChange(match?.email || "");
  }, [workerName, users.data]);

  const sendInvite = async () => {
    setInviting(true);
    try {
      await base44.users.inviteUser(invite.trim(), "user");
      toast.success(`Invite sent to ${invite.trim()}. Once they sign in with Google, they appear in this list.`);
      setInvite("");
    } catch (error) {
      toast.error(error.message || "Could not send the invite.");
    } finally {
      setInviting(false);
    }
  };

  return <div className="space-y-2">
    <label className="block text-xs">Their Gmail login
      <select required className="mt-1 h-9 w-full rounded-md border border-input bg-background px-3 text-sm" value={email} onChange={(event) => onChange(event.target.value)}>
        <option value="">{users.isPending ? "Loading signed-in people…" : "Choose who signed in"}</option>
        {list.map((user) => <option key={user.id} value={user.email}>{user.full_name ? `${user.full_name} (${user.email})` : user.email}</option>)}
      </select>
    </label>
    <div className="flex gap-2">
      <Input type="email" maxLength={200} value={invite} onChange={(event) => setInvite(event.target.value)} placeholder="Not listed? Invite their Gmail" className="h-8 text-xs" />
      <Button type="button" size="sm" variant="outline" disabled={!invite.trim() || inviting} onClick={sendInvite}>{inviting ? "Sending…" : "Invite"}</Button>
    </div>
  </div>;
}