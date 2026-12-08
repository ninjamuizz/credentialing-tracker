import { redirect } from "@tanstack/react-router";

export const isManagerUser = (user) =>
  user?.role === "admin" || ["admin", "manager"].includes(user?.app_role);

// beforeLoad for manager/admin pages: a rep opening the URL directly is sent to the dashboard.
export function requireManagerPage({ context }) {
  if (!isManagerUser(context.user)) throw redirect({ to: "/" });
}