import { Link, createFileRoute } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/PageHeader";
import { ReportSection } from "@/components/ReportSection";
import { SaveButton } from "@/components/SaveButton";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import { reportQuery, savedQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/careers")({
  head: () => ({
    meta: [{ title: "Careers — PathFinder AI" }, { name: "robots", content: "noindex" }],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(reportQuery("careers")),
      context.queryClient.ensureQueryData(savedQuery),
    ]),
  component: Careers,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className="font-semibold">{clamp(value)}%</span>
      </div>
      <Progress value={clamp(value)} className="mt-1 h-2" />
    </div>
  );
}

function Careers() {
  return (
    <div>
      <PageHeader
        title="Careers"
        description="Careers that suit you, with how well each fits and how ready you are today. Scores are AI estimates from your profile."
        action={
          <Button asChild variant="outline">
            <Link to="/compare">Compare two careers</Link>
          </Button>
        }
      />
      <ReportSection
        kind="careers"
        label="Recommend careers"
        emptyText="Get career matches based on your interests, strengths, skills and academic records."
      >
        {(r) => (
          <div className="space-y-4">
            {r.careers.map((c) => (
              <article key={c.title} className="rounded-2xl border border-border bg-card p-5">
                <h2 className="text-lg font-semibold">{c.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Meter label="Compatibility" value={c.compatibility} />
                  <Meter label="Readiness today" value={c.readiness} />
                </div>
                <p className="mt-4 text-sm">{c.why_match}</p>
                <div className="mt-4 space-y-3 text-sm">
                  {c.skills_you_have.length > 0 ? (
                    <div>
                      <p className="mb-1 font-medium">Skills you already have</p>
                      <div className="flex flex-wrap gap-1.5">
                        {c.skills_you_have.map((s) => (
                          <Badge key={s} variant="secondary">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  <div>
                    <p className="mb-1 font-medium">Skills to build</p>
                    <div className="flex flex-wrap gap-1.5">
                      {c.skills_missing.map((s) => (
                        <Badge key={s} variant="outline">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <p>
                    <span className="font-medium">Usual education:</span>{" "}
                    <span className="text-muted-foreground">{c.typical_education}</span>
                  </p>
                  <div>
                    <p className="mb-1 font-medium">First steps</p>
                    <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                      {c.first_steps.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <Link to="/roadmap" search={{ target: c.title }}>
                      Build a roadmap for this
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link to="/opportunities" search={{ role: c.title }}>
                      Find opportunities
                    </Link>
                  </Button>
                  <SaveButton kind="career" title={c.title} details={c} />
                </div>
              </article>
            ))}
          </div>
        )}
      </ReportSection>
    </div>
  );
}
