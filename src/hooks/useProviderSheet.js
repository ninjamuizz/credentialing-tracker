import { useInfiniteQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getProviderSheet } from "@/lib/sheet-query-fns";
import { useTracker } from "@/lib/TrackerContext";

export default function useProviderSheet(providerId) {
  const get = useServerFn(getProviderSheet);
  const { version } = useTracker();
  return useInfiniteQuery({
    queryKey: ["provider-sheet", providerId, version],
    queryFn: ({ pageParam }) => get({ data: { providerId, cursor: pageParam } }),
    enabled: Boolean(providerId), initialPageParam: undefined,
    getNextPageParam: (page) => page.has_more ? page.next_cursor : undefined,
    staleTime: 30000,
  });
}