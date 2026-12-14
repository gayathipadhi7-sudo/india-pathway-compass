import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import { stageLabel } from "@/lib/constants";
import { deliverFile } from "@/lib/download";
import { nextSteps, topCareers } from "@/lib/plan";
import { buildPlanPdf } from "@/lib/plan-pdf";
import { profileQuery, reportQuery, savedQuery, stepsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/plan")({
  head: () => ({
    meta: [{ title: "My career plan — PathFinder AI" }, { name: "robots", content: "noindex" }],
  }),
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(profileQuery),
      queryClient.ensureQueryData(reportQuery("analysis")),
      queryClient.ensureQueryData(reportQuery("careers")),
      queryClient.ensureQueryData(reportQuery("pathways")),
      queryClient.ensureQueryData(stepsQuery),
      queryClient.ensureQueryData(savedQuery),
    ]),
  component: Plan,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Missing({
  to,
  text,
  label,
}: {
  to: "/insights" | "/careers" | "/pathways" | "/roadmap";
  text: string;
  label: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border p-4 text-sm">
      <p className="text-muted-foreground">{text}</p>
      <Button asChild size="sm" variant="outline" className="mt-3">
        <Link to={to}>{label}</Link>
      </Button>
    </div>
  );
}

function Plan() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { data: analysis } = useSuspenseQuery(reportQuery("analysis"));
  const { data: careersReport } = useSuspenseQuery(reportQuery("careers"));
  const { data: pathwaysReport } = useSuspenseQuery(reportQuery("pathways"));
  const { data: steps } = useSuspenseQuery(stepsQuery);
  const { data: saved } = useSuspenseQuery(savedQuery);
  const [exporting, setExporting] = useState(false);

  const careers = topCareers(careersReport?.content.careers ?? []);
  const pathways = (pathwaysReport?.content.pathways ?? []).slice(0, 3);
  const todo = nextSteps(steps);
  const strengths = (analysis?.content.strengths ?? []).slice(0, 4);
  const actions = (analysis?.content.next_actions ?? []).slice(0, 4);
  const favouriteCareers = saved.filter((s) => s.kind === "career").map((s) => s.title);
  const favouritePathways = saved.filter((s) => s.kind === "pathway").map((s) => s.title);
  const about = [
    stageLabel(profile.education_stage),
    profile.current_course,
    profile.target_goal ? `Goal: ${profile.target_goal}` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const hasContent = careers.length + pathways.length + todo.length + strengths.length > 0;

  const download = async () => {
    setExporting(true);
    try {
      const blob = await buildPlanPdf({
        name: profile.full_name,
        about,
        favouriteCareers,
        favouritePathways,
        careers,
        pathways,
        strengths: strengths.map((s) => s.title),
        actions,
        steps: todo.map((s) => ({ title: s.title, duration: s.duration })),
      });
      await deliverFile(blob, "my-career-plan.pdf");
      window.__lovableEvents?.track?.("project.career_plan_downloaded", {});
    } catch (e) {
      console.error(e);
      toast.error("The PDF could not be created. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="My career plan"
        description="Your results in one place. It updates whenever you refresh a result, so come back to it any time, or download it to keep and share with a parent or teacher."
        action={
          <Button onClick={download} disabled={!hasContent || exporting}>
            {exporting ? <Loader2 className="animate-spin" /> : <Download />}
            Download as PDF
          </Button>
        }
      />
      {about ? (
        <p className="mb-6 rounded-2xl bg-secondary p-4 text-sm text-secondary-foreground">
          {about}
        </p>
      ) : null}

      <div className="space-y-8">
        {saved.length > 0 ? (
          <section>
            <h2 className="mb-3 text-lg font-semibold">My favourites</h2>
            <div className="flex flex-wrap gap-2">
              {saved.map((s) => (
                <Badge key={s.id} variant="secondary" className="text-sm">
                  {s.title}
                  <span className="ml-1.5 font-normal text-muted-foreground">
                    {s.kind === "career" ? "career" : "pathway"}
                  </span>
                </Badge>
              ))}
            </div>
          </section>
        ) : null}

        <section>
          <h2 className="mb-3 text-lg font-semibold">Top career matches</h2>
          {careers.length > 0 ? (
            <ul className="space-y-3">
              {careers.map((c) => (
                <li key={c.title} className="rounded-xl border border-border bg-card p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{c.title}</h3>
                    <Badge variant="secondary">Fit {Math.round(c.compatibility)}%</Badge>
                    <Badge variant="outline">Ready today {Math.round(c.readiness)}%</Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{c.why_match}</p>
                  {c.skills_missing.length > 0 ? (
                    <p className="mt-2 text-sm">
                      <span className="font-medium">Skills to build:</span>{" "}
                      <span className="text-muted-foreground">{c.skills_missing.join(", ")}</span>
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <Missing
              to="/careers"
              text="You have no career matches yet."
              label="Find matching careers"
            />
          )}
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold">Education pathways</h2>
          {pathways.length > 0 ? (
            <ul className="space-y-3">
              {pathways.map((p) => (
                <li key={p.title} className="rounded-xl border border-border bg-card p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{p.title}</h3>
                    <Badge variant="secondary">{p.type}</Badge>
                    <Badge variant="outline">{p.duration}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{p.eligibility}</p>
                </li>
              ))}
            </ul>
          ) : (
            <Missing
              to="/pathways"
              text="You have no study options yet."
              label="See education pathways"
            />
          )}
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold">My strengths</h2>
          {strengths.length > 0 ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {strengths.map((s) => (
                <li key={s.title} className="rounded-xl border border-border bg-card p-4 text-sm">
                  <p className="font-medium">{s.title}</p>
                  <p className="mt-1 text-muted-foreground">{s.evidence}</p>
                </li>
              ))}
            </ul>
          ) : (
            <Missing to="/insights" text="You have no analysis yet." label="Get your analysis" />
          )}
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold">What to do next</h2>
          {todo.length + actions.length > 0 ? (
            <ol className="list-decimal space-y-2 pl-5 text-sm">
              {todo.map((s) => (
                <li key={s.id}>
                  <span className="font-medium">{s.title}</span>
                  {s.duration ? <span className="text-muted-foreground"> · {s.duration}</span> : null}
                </li>
              ))}
              {actions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ol>
          ) : null}
          {steps.length === 0 ? (
            <div className={todo.length + actions.length > 0 ? "mt-3" : ""}>
              <Missing
                to="/roadmap"
                text="You have no skill roadmap yet."
                label="Build your skill roadmap"
              />
            </div>
          ) : todo.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              You have finished every step on your skill roadmap.
            </p>
          ) : null}
        </section>
      </div>

      <p className="mt-8 text-xs text-muted-foreground">
        Scores and suggestions are AI estimates from your profile: guidance, not a guarantee.
        Confirm eligibility, exam dates and fees on official websites.
      </p>
    </div>
  );
}
