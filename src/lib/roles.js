import { useAuth } from "@/lib/AuthContext";

export const ROLE_LABEL = {
  admin: "Admin",
  manager: "Manager",
  rep: "Credentialing rep",
  viewer: "Viewer",
  client: "Client",
};

/**
 * Resolves the working role for the signed-in user.
 * Platform admins are admins; managers carry app_role "manager"; everyone else is a rep (worker).
 */
export function useAppRole() {
  const { user } = useAuth();
  if (!user) return "viewer";
  if (user.role === "admin") return "admin";
  if (user.app_role === "manager" || user.app_role === "admin") return "manager";
  return user.app_role === "viewer" || user.app_role === "client" ? user.app_role : "rep";
}

export function useIsManager() {
  const role = useAppRole();
  return role === "admin" || role === "manager";
}