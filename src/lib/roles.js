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
 * Platform role stays admin/user; the credentialing role lives on `app_role`.
 */
export function useAppRole() {
  const { user } = useAuth();
  if (!user) return "viewer";
  if (user.app_role && user.app_role !== "admin") return user.app_role;
  return user.role === "admin" ? "admin" : "rep";
}

export function useIsManager() {
  const role = useAppRole();
  return role === "admin" || role === "manager";
}