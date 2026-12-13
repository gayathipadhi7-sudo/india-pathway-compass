import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Download, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/PageHeader";
import { ReportSection } from "@/components/ReportSection";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import { TagInput } from "@/components/TagInput";
import { deliverFile } from "@/lib/download";
import { profileQuery, recordsQuery, reportQuery, resumeQuery, uid } from "@/lib/queries";
import { EMPTY_RESUME, type ResumeData } from "@/lib/reports";
import { buildResumePdf } from "@/lib/resume-pdf";

export const Route = createFileRoute("/_authenticated/resume")({
  head: () => ({
    meta: [{ title: "Resume — PathFinder AI" }, { name: "robots", content: "noindex" }],
  }),
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(resumeQuery),
      queryClient.ensureQueryData(profileQuery),
      queryClient.ensureQueryData(recordsQuery),
      queryClient.ensureQueryData(reportQuery("resume_review")),
    ]),
  component: ResumePage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

type Block = { title: string; place: string; period: string; details: string };

function Blocks({
  title,
  items,
  onChange,
  labels,
  simple = false,
}: {
  title: string;
  items: Block[];
  onChange: (next: Block[]) => void;
  labels: { title: string; place: string };
  simple?: boolean;
}) {
  const set = (i: number, patch: Partial<Block>) =>
    onChange(items.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Button
          size="sm"
          variant="outline"
          onClick={() => onChange([...items, { title: "", place: "", period: "", details: "" }])}
        >
          <Plus /> Add
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing added yet.</p>
      ) : null}
      <div className="space-y-4">
        {items.map((item, i) => (
          <div key={i} className="space-y-2 rounded-xl bg-muted p-3">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <Input
                aria-label={`${title} ${i + 1}: ${labels.title}`}
                placeholder={labels.title}
                maxLength={120}
                value={item.title}
                onChange={(e) => set(i, { title: e.target.value })}
              />
              <Button
                size="icon"
                variant="ghost"
                aria-label={`Remove ${title} ${i + 1}`}
                onClick={() => onChange(items.filter((_, j) => j !== i))}
              >
                <Trash2 />
              </Button>
            </div>
            {!simple ? (
              <div className="grid gap-2 sm:grid-cols-2">
                <Input
                  aria-label={`${title} ${i + 1}: ${labels.place}`}
                  placeholder={labels.place}
                  maxLength={120}
                  value={item.place}
                  onChange={(e) => set(i, { place: e.target.value })}
                />
                <Input
                  aria-label={`${title} ${i + 1}: period`}
                  placeholder="Period, e.g. 2022 – 2025"
                  maxLength={40}
                  value={item.period}
                  onChange={(e) => set(i, { period: e.target.value })}
                />
              </div>
            ) : null}
            <Textarea
              aria-label={`${title} ${i + 1}: details`}
              placeholder="Details, one point per line"
              maxLength={1200}
              rows={3}
              value={item.details}
              onChange={(e) => set(i, { details: e.target.value })}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

function ResumePage() {
  const queryClient = useQueryClient();
  const { data: saved } = useSuspenseQuery(resumeQuery);
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { data: records } = useSuspenseQuery(recordsQuery);
  const [resume, setResume] = useState<ResumeData>(() => ({ ...EMPTY_RESUME, ...saved }));
  const [exporting, setExporting] = useState(false);
  const set = <K extends keyof ResumeData>(key: K, value: ResumeData[K]) =>
    setResume((r) => ({ ...r, [key]: value }));

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("resumes")
        .upsert({
          user_id: await uid(),
          data: JSON.parse(JSON.stringify(resume)),
          updated_at: new Date().toISOString(),
        });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.setQueryData(resumeQuery.queryKey, resume);
      toast.success("Resume saved.");
      window.__lovableEvents?.track?.("project.resume_saved", {});
    },
    onError: () => toast.error("Your resume could not be saved. Please try again."),
  });

  const fillFromProfile = async () => {
    const { data } = await supabase.auth.getSession();
    setResume((r) => ({
      ...r,
      name: r.name || profile.full_name,
      email: r.email || (data.session?.user.email ?? ""),
      phone: r.phone || profile.phone,
      location: r.location || [profile.city, profile.state].filter(Boolean).join(", "),
      skills: r.skills.length > 0 ? r.skills : profile.skills,
      education:
        r.education.length > 0
          ? r.education
          : [...records].reverse().map((rec) => ({
              title: [rec.level, rec.stream].filter(Boolean).join(" — "),
              place: [rec.institution, rec.board_or_university].filter(Boolean).join(", "),
              period: rec.year ? String(rec.year) : "",
              details:
                rec.score !== null
                  ? `Score: ${rec.score}${rec.score_type === "cgpa" ? " CGPA" : "%"}`
                  : "",
            })),
    }));
    toast.success("Filled the empty parts from your profile. Review and save.");
  };

  const exportPdf = async () => {
    setExporting(true);
    try {
      const blob = await buildResumePdf(resume);
      await deliverFile(blob, `${(resume.name || "resume").replace(/[^\w]+/g, "-")}-resume.pdf`);
      window.__lovableEvents?.track?.("project.resume_pdf_downloaded", {});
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
        title="Resume"
        description="Build your resume, save it to your account, download it as a PDF and get an AI review."
      />
      <div className="mb-5 flex flex-wrap gap-2">
        <Button onClick={() => save.mutate()} disabled={save.isPending}>
          Save resume
        </Button>
        <Button variant="outline" onClick={exportPdf} disabled={exporting}>
          <Download /> Download PDF
        </Button>
        <Button variant="ghost" onClick={fillFromProfile}>
          Fill from my profile
        </Button>
      </div>

      <div className="space-y-5">
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-3 text-lg font-semibold">Contact</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {(
              [
                ["name", "Full name"],
                ["email", "Email"],
                ["phone", "Phone"],
                ["location", "City, State"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="space-y-1.5">
                <Label htmlFor={`r-${key}`}>{label}</Label>
                <Input
                  id={`r-${key}`}
                  maxLength={120}
                  value={resume[key]}
                  onChange={(e) => set(key, e.target.value)}
                />
              </div>
            ))}
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="r-links">Links (LinkedIn, GitHub, portfolio)</Label>
              <Input
                id="r-links"
                maxLength={250}
                value={resume.links}
                onChange={(e) => set("links", e.target.value)}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="r-summary">Profile summary</Label>
              <Textarea
                id="r-summary"
                rows={4}
                maxLength={800}
                value={resume.summary}
                onChange={(e) => set("summary", e.target.value)}
              />
            </div>
          </div>
        </section>

        <Blocks
          title="Education"
          items={resume.education}
          onChange={(v) => set("education", v)}
          labels={{ title: "Course / class", place: "School, college or board" }}
        />
        <Blocks
          title="Experience"
          items={resume.experience}
          onChange={(v) => set("experience", v)}
          labels={{ title: "Role", place: "Organisation" }}
        />
        <Blocks
          title="Projects"
          simple
          items={resume.projects.map((p) => ({ ...p, place: "", period: "" }))}
          onChange={(v) =>
            set(
              "projects",
              v.map(({ title, details }) => ({ title, details })),
            )
          }
          labels={{ title: "Project name", place: "" }}
        />

        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-3 text-lg font-semibold">Skills</h2>
          <TagInput value={resume.skills} onChange={(v) => set("skills", v)} />
          <h2 className="mb-3 mt-6 text-lg font-semibold">Achievements</h2>
          <TagInput
            value={resume.achievements}
            onChange={(v) => set("achievements", v)}
            placeholder="Type an achievement and press Enter"
          />
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold">AI resume review</h2>
          <ReportSection
            kind="resume_review"
            label="Review my saved resume"
            emptyText="Save your resume first. The AI then scores it and tells you exactly what to improve."
          >
            {(r) => (
              <div className="space-y-4 rounded-2xl border border-border bg-card p-5 text-sm">
                <div>
                  <div className="flex justify-between font-medium">
                    <span>Resume score</span>
                    <span>{Math.max(0, Math.min(100, Math.round(r.score)))} / 100</span>
                  </div>
                  <Progress value={Math.max(0, Math.min(100, r.score))} className="mt-1 h-2" />
                </div>
                <p>{r.summary}</p>
                <div>
                  <p className="mb-1 font-medium">What works</p>
                  <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                    {r.strengths.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="mb-1 font-medium">What to improve</p>
                  <ul className="space-y-2">
                    {r.improvements.map((s) => (
                      <li key={s.section + s.issue} className="rounded-lg bg-muted p-3">
                        <span className="font-medium">{s.section}:</span> {s.issue}
                        <span className="block text-muted-foreground">Fix: {s.suggestion}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                {r.missing_keywords.length > 0 ? (
                  <p>
                    <span className="font-medium">Words recruiters may look for:</span>{" "}
                    <span className="text-muted-foreground">{r.missing_keywords.join(", ")}</span>
                  </p>
                ) : null}
                <div>
                  <p className="mb-1 font-medium">Suggested profile summary</p>
                  <p className="rounded-lg bg-secondary p-3 text-secondary-foreground">
                    {r.rewritten_summary}
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-2"
                    onClick={() => set("summary", r.rewritten_summary)}
                  >
                    Use this summary
                  </Button>
                </div>
              </div>
            )}
          </ReportSection>
        </section>
      </div>
    </div>
  );
}
