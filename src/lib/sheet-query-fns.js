import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

export const getProviderSheet = createServerFn({ method: "GET" }).middleware([requireUser])
  .validator(z.object({ providerId: z.string().min(1).max(100), cursor: z.string().max(2000).optional() }))
  .handler(async ({ data, context }) => {
    const client = context.getBase44();
    const query = { provider_id: data.providerId };
    const [provider, page, grouped] = await Promise.all([
      client.entities.Provider.get(data.providerId),
      client.entities.Application.filter(query, { sort: "payer_name", limit: 25, ...(data.cursor ? {cursor: data.cursor} : {}) }),
      client.entities.Application.aggregate({ query, groupBy: "status" }),
    ]);
    const counts = Object.fromEntries(grouped.rows.map((row) => [row.status, row.count]));
    return { ...page, providerName: provider.full_name, reported: Number(provider.app_total || 0), counts, total: grouped.rows.reduce((total, row) => total + row.count, 0) };
  });