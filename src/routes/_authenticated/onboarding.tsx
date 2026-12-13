import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Logo } from "@/components/Logo";
import { ProfileFields, partError, toDraft, type ProfilePart } from "@/components/ProfileFields";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import { profileQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({
    meta: [
      { title: "Set up your profile — PathFinder AI" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery),
  component: Onboarding,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const STEPS: { part: ProfilePart; title: string; text: string }[] = [
  { part: "about", title: "About you", text: "Let's start with the basics." },
  { part: "education", title: "Your studies", text: "This decides which options we show you." },
  {
    part: "self",
    title: "Interests and skills",
    text: "Pick from the suggestions or type your own.",
  },
  { part: "goals", title: "Your goal", text: "Last step. You can change all of this later." },
];

function Onboarding() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [draft, setDraft] = useState(() => toDraft(profile));
  const [index, setIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const step = STEPS[index] ?? STEPS[0]!;
  const last = index === STEPS.length - 1;

  const next = async () => {
    const problem = partError(draft, step.part);
    if (problem) {
      toast.error(problem);
      return;
    }
    setSaving(true);
    // Each step is saved as it is finished, so a student who stops halfway keeps their answers.
    const { data, error } = await supabase
      .from("profiles")
      .update({
        ...draft,
        onboarding_completed: last || profile.onboarding_completed,
        updated_at: new Date().toISOString(),
      })
      .eq("id", profile.id)
      .select("*")
      .single();
    setSaving(false);
    if (error) {
      toast.error("Your answers could not be saved. Please try again.");
      return;
    }
    queryClient.setQueryData(profileQuery.queryKey, data);
    if (last) {
      if (!profile.onboarding_completed) {
        window.__lovableEvents?.track?.("project.onboarding_completed", {
          education_stage: data.education_stage,
        });
      }
      void navigate({ to: "/dashboard" });
    }
    else setIndex(index + 1);
  };

  return (
    <div className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto max-w-xl">
        <Logo />
        <div className="mt-8">
          <p className="text-xs font-medium text-muted-foreground">
            Step {index + 1} of {STEPS.length}
          </p>
          <Progress value={((index + 1) / STEPS.length) * 100} className="mt-2 h-2" />
        </div>
        <div className="mt-6 rounded-2xl border border-border bg-card p-5 sm:p-7">
          <h1 className="text-2xl font-bold">{step.title}</h1>
          <p className="mb-5 mt-1 text-sm text-muted-foreground">{step.text}</p>
          <ProfileFields part={step.part} value={draft} onChange={setDraft} />
          <div className="mt-7 flex justify-between gap-3">
            <Button
              variant="outline"
              disabled={index === 0 || saving}
              onClick={() => setIndex(index - 1)}
            >
              Back
            </Button>
            <Button onClick={next} disabled={saving}>
              {last ? "Finish" : "Save and continue"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
