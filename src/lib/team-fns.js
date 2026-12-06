import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

export const setTeamRole = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ userId: z.string().min(1).max(100), appRole: z.enum(["admin", "manager", "rep", "viewer", "client"]) }))
  .handler(async ({ data, context }) => {
    if (context.user.role !== "admin") throw new Error("Only admins can change team roles.");
    const client = context.getBase44().asServiceRole;
    await client.entities.User.update(data.userId, { app_role: data.appRole });
    await client.entities.AuditLog.create({
      actor: context.user.full_name || context.user.email,
      actor_email: context.user.email,
      action: "update",
      entity: "User",
      entity_id: data.userId,
      summary: `Changed team role to ${data.appRole}`,
    });
    return { ok: true };
  });