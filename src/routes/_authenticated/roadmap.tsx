import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/PageHeader";
import { GenerateButton, useGenerateReport } from "@/components/ReportSection";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import { roadmapProgress } from "@/lib/progress";
import { profileQuery, reportQuery, stepsQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/roadmap")({
  validateSearch: (s: Record<string, unknown>): { target?: string } => {
    const t = s["target"];
    return typeof t === "string" && t.trim() ? { target: t.slice(0, 200) } : {};
  },
  head: () => ({
    meta: [{ title: "Skill roadmap — PathFinder AI" }, { name: "robots", content: "noindex" }],
  }),
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(profileQuery),
      queryClient.ensureQueryData(stepsQuery),
      queryClient.ensureQueryData(reportQuery("skill_gap")),
    ]),
  component: Roadmap,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function Roadmap() {
  const search = Route.useSearch();
  const queryClient = useQueryClient();
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { data: steps } = useSuspenseQuery(stepsQuery);
  const { data: report } = useSuspenseQuery(reportQuery("skill_gap"));
  const [target, setTarget] = useState(
    search.target ?? report?.content.target ?? profile.target_goal,
  );
  const generate = useGenerateReport("skill_gap");

  const toggle = useMutation({
    mutationFn: async (input: { id: string; done: boolean }) => {
      const { error } = await supabase
        .from("roadmap_steps")
        .update({ done: input.done })
        .eq("id", input.id);
      if (error) throw error;
    },
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: stepsQuery.queryKey });
      queryClient.setQueryData(stepsQuery.queryKey, (old) =>
        old?.map((s) => (s.id === input.id ? { ...s, done: input.done } : s)),
      );
    },
    onSuccess: (_result, input) => {
      if (input.done) window.__lovableEvents?.track?.("project.roadmap_step_completed", {});
    },
    onError: () => toast.error("Your progress could not be saved. Please try again."),
    onSettled: () => queryClient.invalidateQueries({ queryKey: stepsQuery.queryKey }),
  });

  const progress = roadmapProgress(steps);

  return (
    <div>
      <PageHeader
        title="Skill roadmap"
        description="See which skills you are missing for your goal and tick off the steps as you learn."
      />

      <div className="rounded-2xl border border-border bg-card p-5">
        <Label htmlFor="target">Career or goal</Label>
        <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
          <Input
            id="target"
            maxLength={200}
            placeholder="e.g. Data analyst"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          />
          <GenerateButton
            pending={generate.isPending}
            label={steps.length > 0 ? "Build a new roadmap" : "Build my roadmap"}
            disabled={!target.trim()}
            onClick={() => generate.mutate({ target: target.trim() })}
          />
        </div>
        {steps.length > 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Building a new roadmap replaces the current steps and their ticks.
          </p>
        ) : null}
      </div>

      {report ? (
        <div className="mt-5 rounded-2xl border border-border bg-card p-5">
          <h2 className="text-lg font-semibold">Skill gaps for {report.content.target}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{report.content.summary}</p>
          <ul className="mt-4 divide-y divide-border text-sm">
            {report.content.gaps.map((g) => (
              <li
                key={g.skill}
                className="grid gap-1 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
              >
                <div className="min-w-0">
                  <p className="font-medium">{g.skill}</p>
                  <p className="text-muted-foreground">
                    Now: {g.current_level} → Needed: {g.target_level}
                  </p>
                </div>
                <Badge
                  variant={g.importance === "High" ? "default" : "secondary"}
                  className="w-fit"
                >
                  {g.importance} priority
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {steps.length > 0 ? (
        <div className="mt-5 rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Learning steps</h2>
            <span className="text-sm font-semibold">{progress}% done</span>
          </div>
          <Progress value={progress} className="mt-2 h-2" />
          <ol className="mt-4 space-y-3">
            {steps.map((s, i) => (
              <li
                key={s.id}
                className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl border border-border p-3"
              >
                <Checkbox
                  id={`step-${s.id}`}
                  className="mt-1"
                  checked={s.done}
                  onCheckedChange={(v) => toggle.mutate({ id: s.id, done: v === true })}
                />
                <label htmlFor={`step-${s.id}`} className="min-w-0 cursor-pointer text-sm">
                  <span
                    className={`block font-medium ${s.done ? "text-muted-foreground line-through" : ""}`}
                  >
                    {i + 1}. {s.title}
                  </span>
                  <span className="block text-muted-foreground">{s.description}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {s.skill}
                    {s.duration ? ` · about ${s.duration}` : ""}
                  </span>
                </label>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  );
}
