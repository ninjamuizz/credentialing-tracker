import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";
import { getProviderApplicationStatus } from "@/lib/provider-status.server";

export const Route = createFileRoute("/api/agent/application-status")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      GET: async ({ request, context }) => {
        const params = new URL(request.url).searchParams;
        const result = await getProviderApplicationStatus({
          client: context.getBase44().asServiceRole,
          user: context.user,
          providerQuery: (params.get("provider") || "").slice(0, 200),
          payer: (params.get("payer") || "").slice(0, 200),
        });
        return Response.json(result);
      },
    },
  },
});