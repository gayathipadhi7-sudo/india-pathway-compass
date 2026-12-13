import type { Tables } from "@/integrations/supabase/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TagInput } from "@/components/TagInput";
import {
  INTEREST_SUGGESTIONS,
  SKILL_SUGGESTIONS,
  STAGES,
  STATES,
  STRENGTH_SUGGESTIONS,
  courseLabel,
} from "@/lib/constants";

export type ProfileDraft = Pick<
  Tables<"profiles">,
  | "full_name"
  | "phone"
  | "state"
  | "city"
  | "education_stage"
  | "current_course"
  | "institution"
  | "target_goal"
  | "interests"
  | "skills"
  | "strengths"
  | "preferred_locations"
  | "languages"
>;

export function toDraft(p: Tables<"profiles">): ProfileDraft {
  const {
    full_name,
    phone,
    state,
    city,
    education_stage,
    current_course,
    institution,
    target_goal,
    interests,
    skills,
    strengths,
    preferred_locations,
    languages,
  } = p;
  return {
    full_name,
    phone,
    state,
    city,
    education_stage,
    current_course,
    institution,
    target_goal,
    interests,
    skills,
    strengths,
    preferred_locations,
    languages,
  };
}

export type ProfilePart = "about" | "education" | "self" | "goals";

/** Returns what is still missing in one part, or "" when it can be saved. */
export function partError(d: ProfileDraft, part: ProfilePart): string {
  if (part === "about" && (!d.full_name.trim() || !d.state))
    return "Please enter your name and state.";
  if (part === "education" && !d.education_stage)
    return "Please choose where you are in your studies.";
  if (part === "self" && d.interests.length === 0) return "Add at least one interest.";
  return "";
}

export const selectClass =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40";

export function ProfileFields({
  part,
  value,
  onChange,
}: {
  part: ProfilePart;
  value: ProfileDraft;
  onChange: (next: ProfileDraft) => void;
}) {
  const set = <K extends keyof ProfileDraft>(key: K, v: ProfileDraft[K]) =>
    onChange({ ...value, [key]: v });

  if (part === "about") {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="full_name">Full name</Label>
          <Input
            id="full_name"
            maxLength={100}
            value={value.full_name}
            onChange={(e) => set("full_name", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="state">State</Label>
          <select
            id="state"
            className={selectClass}
            value={value.state}
            onChange={(e) => set("state", e.target.value)}
          >
            <option value="">Select your state</option>
            {STATES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="city">City / town</Label>
          <Input
            id="city"
            maxLength={80}
            value={value.city}
            onChange={(e) => set("city", e.target.value)}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="phone">Phone (optional)</Label>
          <Input
            id="phone"
            type="tel"
            maxLength={15}
            value={value.phone}
            onChange={(e) => set("phone", e.target.value)}
          />
        </div>
      </div>
    );
  }

  if (part === "education") {
    return (
      <div className="space-y-4">
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Where are you in your studies?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {STAGES.map((s) => (
              <label
                key={s.value}
                className={`cursor-pointer rounded-xl border p-3 text-sm ${
                  value.education_stage === s.value
                    ? "border-primary bg-secondary"
                    : "border-border bg-card"
                }`}
              >
                <input
                  type="radio"
                  name="stage"
                  className="sr-only"
                  checked={value.education_stage === s.value}
                  onChange={() => set("education_stage", s.value)}
                />
                <span className="font-medium">{s.label}</span>
                <span className="block text-xs text-muted-foreground">{s.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {value.education_stage ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="current_course">{courseLabel(value.education_stage)}</Label>
              <Input
                id="current_course"
                maxLength={120}
                value={value.current_course}
                onChange={(e) => set("current_course", e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="institution">School / college name</Label>
              <Input
                id="institution"
                maxLength={150}
                value={value.institution}
                onChange={(e) => set("institution", e.target.value)}
              />
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  if (part === "self") {
    return (
      <div className="space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="interests">What are you interested in?</Label>
          <TagInput
            id="interests"
            value={value.interests}
            onChange={(v) => set("interests", v)}
            suggestions={INTEREST_SUGGESTIONS}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="skills">Skills you already have</Label>
          <TagInput
            id="skills"
            value={value.skills}
            onChange={(v) => set("skills", v)}
            suggestions={SKILL_SUGGESTIONS}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="strengths">Your strengths</Label>
          <TagInput
            id="strengths"
            value={value.strengths}
            onChange={(v) => set("strengths", v)}
            suggestions={STRENGTH_SUGGESTIONS}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="target_goal">Your goal (it's fine if you're not sure yet)</Label>
        <Input
          id="target_goal"
          maxLength={200}
          placeholder="e.g. Software engineer, Nurse, Government job, Not sure"
          value={value.target_goal}
          onChange={(e) => set("target_goal", e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="preferred_locations">Where would you like to study or work?</Label>
        <TagInput
          id="preferred_locations"
          value={value.preferred_locations}
          onChange={(v) => set("preferred_locations", v)}
          placeholder="e.g. Hyderabad"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="languages">Languages you know</Label>
        <TagInput
          id="languages"
          value={value.languages}
          onChange={(v) => set("languages", v)}
          suggestions={["English", "Hindi", "Telugu", "Tamil", "Kannada", "Marathi", "Bengali"]}
        />
      </div>
    </div>
  );
}
