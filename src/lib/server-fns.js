import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  importSheet,
  listPortalSecrets,
  revealPortalSecret,
  runAutomations,
  savePortalSecret,
  syncProvider,
} from "@/lib/tracker.server";

export const refreshAutomations = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) =>
    runAutomations({ client: context.getBase44().asServiceRole, user: context.user }),
  );

export const syncLinxmdProvider = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ providerId: z.string().min(1) }))
  .handler(async ({ data, context }) =>
    syncProvider({ client: context.getBase44().asServiceRole, providerId: data.providerId }),
  );

export const importTrackerSheet = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      fileUrl: z.string().min(1),
      kind: z.enum(["tracker", "submissions"]),
    }),
  )
  .handler(async ({ data, context }) =>
    importSheet({ client: context.getBase44().asServiceRole, fileUrl: data.fileUrl, kind: data.kind }),
  );

export const savePortalSecretFn = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().optional(),
      practiceId: z.string().optional(),
      providerId: z.string().optional(),
      portal: z.string().min(1).max(120),
      label: z.string().max(120).optional(),
      username: z.string().min(1).max(200),
      secret: z.string().min(1).max(500),
      notes: z.string().max(1000).optional(),
    }),
  )
  .handler(async ({ data, context }) =>
    savePortalSecret({ client: context.getBase44().asServiceRole, user: context.user, payload: data }),
  );

export const listPortalSecretsFn = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) =>
    listPortalSecrets({ client: context.getBase44().asServiceRole, user: context.user }),
  );

export const revealPortalSecretFn = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) =>
    revealPortalSecret({ client: context.getBase44().asServiceRole, user: context.user, id: data.id }),
  );