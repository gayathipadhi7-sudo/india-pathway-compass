import { createFileRoute } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/PageHeader";
import { ReportSection } from "@/components/ReportSection";
import { SaveButton } from "@/components/SaveButton";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import { reportQuery, savedQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/pathways")({
  head: () => ({
    meta: [{ title: "Education pathways — PathFinder AI" }, { name: "robots", content: "noindex" }],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(reportQuery("pathways")),
      context.queryClient.ensureQueryData(savedQuery),
    ]),
  component: Pathways,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Pathways() {
  return (
    <div>
      <PageHeader
        title="Education pathways"
        description="What you can study next from where you are now, in order of best fit."
      />
      <ReportSection
        kind="pathways"
        label="Recommend pathways"
        emptyText="Get study options matched to your current stage, marks, interests and goal."
      >
        {(r) => (
          <div className="space-y-4">
            <p className="rounded-2xl bg-secondary p-4 text-sm text-secondary-foreground">
              {r.overview}
            </p>
            {r.pathways.map((p, i) => (
              <article key={p.title} className="rounded-2xl border border-border bg-card p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex size-7 items-center justify-center rounded-full bg-saffron text-sm font-bold text-saffron-foreground">
                    {i + 1}
                  </span>
                  <h2 className="text-lg font-semibold">{p.title}</h2>
                  <Badge variant="secondary">{p.type}</Badge>
                  <Badge variant="outline">{p.duration}</Badge>
                </div>
                <p className="mt-3 text-sm">{p.why_fit}</p>
                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="font-medium">Eligibility</dt>
                    <dd className="text-muted-foreground">{p.eligibility}</dd>
                  </div>
                  <div>
                    <dt className="font-medium">Entrance exams</dt>
                    <dd className="text-muted-foreground">
                      {p.entrance_exams.length > 0
                        ? p.entrance_exams.join(", ")
                        : "None usually needed"}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium">Can lead to</dt>
                    <dd className="text-muted-foreground">{p.leads_to.join(", ")}</dd>
                  </div>
                  <div>
                    <dt className="font-medium">Keep in mind</dt>
                    <dd className="text-muted-foreground">{p.considerations}</dd>
                  </div>
                </dl>
                <div className="mt-4">
                  <SaveButton kind="pathway" title={p.title} details={p} />
                </div>
              </article>
            ))}
            <p className="text-xs text-muted-foreground">
              Confirm eligibility, exam dates and fees on the official website of each exam or
              college before applying.
            </p>
          </div>
        )}
      </ReportSection>
    </div>
  );
}
