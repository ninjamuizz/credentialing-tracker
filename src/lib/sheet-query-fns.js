import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const STATUSES = ["not_started", "submitted", "in_process", "pending", "panel_closed", "out_of_state", "approved", "denied", "withdrawn", "suspended"];

export const getProviderSheet = createServerFn({ method: "GET" }).middleware([requireUser])
  .validator(z.object({ providerId: z.string().min(1).max(100), cursor: z.string().max(2000).optional() }))
  .handler(async ({ data, context }) => {
    const client = context.getBase44();
    const query = { provider_id: data.providerId };
    // Application has a field-level read rule, so aggregate is rejected; count each status instead.
    const [provider, page, total, ...statusCounts] = await Promise.all([
      client.entities.Provider.get(data.providerId),
      client.entities.Application.filter(query, { sort: "payer_name", limit: 25, ...(data.cursor ? {cursor: data.cursor} : {}) }),
      client.entities.Application.count(query),
      ...STATUSES.map((status) => client.entities.Application.count({ ...query, status })),
    ]);
    const counts = Object.fromEntries(STATUSES.map((status, i) => [status, statusCounts[i]]).filter(([, n]) => n > 0));
    return { ...page, providerName: provider.full_name, reported: Number(provider.app_total || 0), counts, total };
  });