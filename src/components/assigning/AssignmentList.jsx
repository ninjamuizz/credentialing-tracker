import { useInfiniteQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listAssignments } from "@/lib/assignment-fns";
import AssignmentCard from "@/components/assigning/AssignmentCard";
import { Button } from "@/components/ui/button";

export default function AssignmentList({ applicationId, status }) {
  const list = useServerFn(listAssignments);
  const query = useInfiniteQuery({ queryKey: ["assignments", applicationId, status], initialPageParam: undefined,
    queryFn: ({ pageParam }) => list({ data: { applicationId, status, cursor: pageParam } }),
    getNextPageParam: (page) => page.has_more ? page.next_cursor : undefined });
  if (query.isPending) return <p className="text-xs text-muted-foreground">Loading assignments…</p>;
  if (query.error) return <p role="alert" className="text-xs text-destructive">{query.error.message}</p>;
  return <div className="space-y-3">
    <p className="text-xs text-muted-foreground">{query.data.pages[0].total} assignment(s)</p>
    {query.data.pages.flatMap((page) => page.items).map((assignment) => <AssignmentCard key={assignment.id} assignment={assignment} />)}
    {!query.data.pages[0].total ? <p className="py-4 text-sm text-muted-foreground">No assignments yet.</p> : null}
    {query.hasNextPage ? <Button variant="outline" size="sm" disabled={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>{query.isFetchingNextPage ? "Loading…" : "Load more assignments"}</Button> : null}
  </div>;
}