import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  importCredentialingGrid,
  importProvidersFromCsv,
  importProvidersFromPdf,
  importSheet,
  listPortalSecrets,
  revealPortalSecret,
  runAutomations,
  savePortalSecret,
  syncProvider,
  verifyVaultKey,
} from "@/lib/tracker.server";
import { importPortalLogins } from "@/lib/portal-import.server";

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
      portalUrl: z.string().max(500).optional(),
      vaultKey: z.string().max(500),
    }),
  )
  .handler(async ({ data, context }) =>
    savePortalSecret({ client: context.getBase44().asServiceRole, user: context.user, payload: data }),
  );

export const verifyVaultKeyFn = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ vaultKey: z.string().min(1).max(500) }))
  .handler(async ({ data, context }) =>
    verifyVaultKey({ client: context.getBase44().asServiceRole, user: context.user, vaultKey: data.vaultKey }),
  );

export const listPortalSecretsFn = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ vaultKey: z.string().max(500) }))
  .handler(async ({ data, context }) =>
    listPortalSecrets({ client: context.getBase44().asServiceRole, vaultKey: data.vaultKey }),
  );

export const revealPortalSecretFn = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(100), vaultKey: z.string().max(500) }))
  .handler(async ({ data, context }) =>
    revealPortalSecret({ client: context.getBase44().asServiceRole, user: context.user, id: data.id, vaultKey: data.vaultKey }),
  );

export const importProvidersCsvFn = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      rows: z
        .array(
          z.object({
            practice_name: z.string().max(200).optional(),
            provider_name: z.string().min(1).max(200),
            credentials: z.string().max(100).optional(),
            specialty: z.string().max(200).optional(),
            npi: z.string().max(40).optional(),
            caqh_id: z.string().max(60).optional(),
            email: z.string().max(200).optional(),
            phone: z.string().max(60).optional(),
            state: z.string().max(60).optional(),
            rep: z.string().max(120).optional(),
            payers: z.string().max(500).optional(),
            no_of_applications: z.string().max(20).optional(),
            approved: z.string().max(20).optional(),
            pending: z.string().max(20).optional(),
            rejected: z.string().max(20).optional(),
            submitted: z.string().max(20).optional(),
            suspended: z.string().max(20).optional(),
          }),
        )
        .max(500),
    }),
  )
  .handler(async ({ data, context }) =>
    importProvidersFromCsv({ client: context.getBase44().asServiceRole, user: context.user, rows: data.rows }),
  );

export const importProvidersPdfFn = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ fileUrl: z.string().min(1) }))
  .handler(async ({ data, context }) =>
    importProvidersFromPdf({ client: context.getBase44().asServiceRole, user: context.user, fileUrl: data.fileUrl }),
  );

export const importPortalLoginsFn = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ fileUrl: z.string().min(1).max(2048), vaultKey: z.string().max(500) }))
  .handler(async ({ data, context }) =>
    importPortalLogins({ client: context.getBase44().asServiceRole, user: context.user, fileUrl: data.fileUrl, vaultKey: data.vaultKey }),
  );

export const importCredentialingGridFn = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      fileUrl: z.string().min(1).max(2048),
      practiceId: z.string().max(100).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    return importCredentialingGrid({
      client: context.getBase44().asServiceRole,
      user: context.user,
      fileUrl: data.fileUrl,
      practiceId: data.practiceId,
    });
  });