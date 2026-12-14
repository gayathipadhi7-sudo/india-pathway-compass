import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import { stageLabel } from "@/lib/constants";
import { profileCompleteness, roadmapProgress } from "@/lib/progress";
import {
  profileQuery,
  recordsQuery,
  reportKindsQuery,
  resumeQuery,
  stepsQuery,
} from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [{ title: "Dashboard — PathFinder AI" }, { name: "robots", content: "noindex" }],
  }),
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(profileQuery),
      queryClient.ensureQueryData(recordsQuery),
      queryClient.ensureQueryData(reportKindsQuery),
      queryClient.ensureQueryData(stepsQuery),
      queryClient.ensureQueryData(resumeQuery),
    ]),
  component: Dashboard,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Dashboard() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { data: records } = useSuspenseQuery(recordsQuery);
  const { data: kinds } = useSuspenseQuery(reportKindsQuery);
  const { data: steps } = useSuspenseQuery(stepsQuery);
  const { data: resume } = useSuspenseQuery(resumeQuery);

  const completeness = profileCompleteness(profile, records.length);
  const roadmap = roadmapProgress(steps);
  const journey = [
    {
      to: "/profile",
      label: "Add your marks",
      text: "Academic records make every result more accurate.",
      done: records.length > 0,
    },
    {
      to: "/insights",
      label: "Get your analysis",
      text: "Strengths, skills and academic performance.",
      done: kinds.includes("analysis"),
    },
    {
      to: "/pathways",
      label: "See education pathways",
      text: "What you can study next.",
      done: kinds.includes("pathways"),
    },
    {
      to: "/careers",
      label: "Find matching careers",
      text: "With fit and readiness scores.",
      done: kinds.includes("careers"),
    },
    {
      to: "/roadmap",
      label: "Build your skill roadmap",
      text: "Close the gaps step by step.",
      done: steps.length > 0,
    },
    {
      to: "/resume",
      label: "Create your resume",
      text: "Build, review and download it.",
      done: resume !== null,
    },
    {
      to: "/interview",
      label: "Practise an interview",
      text: "Questions and feedback for your role.",
      done: kinds.includes("interview"),
    },
  ] as const;
  const doneCount = journey.filter((j) => j.done).length;
  const nextUp = journey.find((j) => !j.done);

  return (
    <div>
      <h1 className="text-2xl font-bold sm:text-3xl">
        Hello, {profile.full_name.split(" ")[0] || "there"}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {stageLabel(profile.education_stage)}
        {profile.current_course ? ` · ${profile.current_course}` : ""}
        {profile.target_goal ? ` · Goal: ${profile.target_goal}` : ""}
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Profile filled in</p>
          <p className="mt-1 font-display text-3xl font-bold">{completeness}%</p>
          <Progress value={completeness} className="mt-3 h-2" />
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Journey steps done</p>
          <p className="mt-1 font-display text-3xl font-bold">
            {doneCount} of {journey.length}
          </p>
          <Progress value={(doneCount / journey.length) * 100} className="mt-3 h-2" />
        </div>
        <div className="rounded-2xl border border-border bg-card p-5">
          <p className="text-sm text-muted-foreground">Skill roadmap</p>
          <p className="mt-1 font-display text-3xl font-bold">
            {steps.length > 0 ? `${roadmap}%` : "Not started"}
          </p>
          <Progress value={roadmap} className="mt-3 h-2" />
        </div>
      </div>

      {nextUp ? (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-sidebar p-5 text-sidebar-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-saffron">Next step</p>
            <p className="mt-1 text-lg font-semibold">{nextUp.label}</p>
            <p className="text-sm text-sidebar-foreground/75">{nextUp.text}</p>
          </div>
          <Button
            asChild
            className="shrink-0 bg-saffron text-saffron-foreground hover:bg-saffron/90"
          >
            <Link to={nextUp.to}>
              Continue <ArrowRight />
            </Link>
          </Button>
        </div>
      ) : null}

      <h2 className="mb-3 mt-8 text-lg font-semibold">Your journey</h2>
      <ul className="space-y-2">
        {journey.map((j) => (
          <li key={j.to}>
            <Link
              to={j.to}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-card p-4 hover:border-primary"
            >
              {j.done ? (
                <CheckCircle2 className="size-5 text-success" />
              ) : (
                <Circle className="size-5 text-muted-foreground" />
              )}
              <span className="min-w-0">
                <span className="block font-medium">{j.label}</span>
                <span className="block text-sm text-muted-foreground">{j.text}</span>
              </span>
              <ArrowRight className="size-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link to="/plan" className="rounded-xl border border-border bg-card p-4 hover:border-primary">
          <span className="font-medium">My career plan</span>
          <span className="block text-sm text-muted-foreground">
            Everything on one page, ready to download and keep.
          </span>
        </Link>
        <Link
          to="/guide"
          className="rounded-xl border border-border bg-card p-4 hover:border-primary"
        >
          <span className="font-medium">How to use PathFinder</span>
          <span className="block text-sm text-muted-foreground">
            What to do first, and how to keep using it later.
          </span>
        </Link>
        <Link
          to="/opportunities"
          className="rounded-xl border border-border bg-card p-4 hover:border-primary"
        >
          <span className="font-medium">Find internships and jobs</span>
          <span className="block text-sm text-muted-foreground">
            Search genuine job sites and official portals.
          </span>
        </Link>
        <Link
          to="/chat"
          className="rounded-xl border border-border bg-card p-4 hover:border-primary"
        >
          <span className="font-medium">Ask the career guide</span>
          <span className="block text-sm text-muted-foreground">
            Chat about any study or career question.
          </span>
        </Link>
      </div>
    </div>
  );
}
