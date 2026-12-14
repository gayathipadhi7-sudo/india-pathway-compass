import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/PageHeader";
import {
  ProfileFields,
  partError,
  selectClass,
  toDraft,
  type ProfilePart,
} from "@/components/ProfileFields";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import { deleteAccount } from "@/lib/ai.functions";
import { RECORD_LEVELS } from "@/lib/constants";
import { downloadBlob } from "@/lib/download";
import { profileQuery, recordsQuery, uid } from "@/lib/queries";
import type { Subject } from "@/lib/reports";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [{ title: "Profile & records — PathFinder AI" }, { name: "robots", content: "noindex" }],
  }),
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(profileQuery),
      queryClient.ensureQueryData(recordsQuery),
    ]),
  component: ProfilePage,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const PARTS: { part: ProfilePart; title: string }[] = [
  { part: "about", title: "About you" },
  { part: "education", title: "Your studies" },
  { part: "self", title: "Interests, skills and strengths" },
  { part: "goals", title: "Goal and preferences" },
];

function ProfilePage() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState(() => toDraft(profile));

  const save = useMutation({
    mutationFn: async () => {
      for (const { part } of PARTS) {
        const problem = partError(draft, part);
        if (problem) throw new Error(problem);
      }
      const { data, error } = await supabase
        .from("profiles")
        .update({ ...draft, updated_at: new Date().toISOString() })
        .eq("id", profile.id)
        .select("*")
        .single();
      if (error) throw new Error("Your profile could not be saved. Please try again.");
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(profileQuery.queryKey, data);
      toast.success("Profile saved.");
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader
        title="Profile & records"
        description="The AI uses what you enter here. Keep it up to date for better guidance."
      />
      <div className="space-y-5">
        {PARTS.map(({ part, title }) => (
          <section key={part} className="rounded-2xl border border-border bg-card p-5">
            <h2 className="mb-4 text-lg font-semibold">{title}</h2>
            <ProfileFields part={part} value={draft} onChange={setDraft} />
          </section>
        ))}
        <Button onClick={() => save.mutate()} disabled={save.isPending}>
          Save profile
        </Button>
        <Records />
        <Privacy />
      </div>
    </div>
  );
}

const emptySubject = { name: "", marks: "", max: "100" };

function Records() {
  const { data: records } = useSuspenseQuery(recordsQuery);
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    level: "10th",
    board: "",
    institution: "",
    stream: "",
    year: "",
    score: "",
    scoreType: "percentage",
  });
  const [subjects, setSubjects] = useState([emptySubject]);

  const add = useMutation({
    mutationFn: async () => {
      const score = form.score === "" ? null : Number(form.score);
      const limit = form.scoreType === "cgpa" ? 10 : 100;
      if (score !== null && (!Number.isFinite(score) || score < 0 || score > limit)) {
        throw new Error(`Score must be between 0 and ${limit}.`);
      }
      const year = form.year === "" ? null : Number(form.year);
      if (year !== null && (!Number.isInteger(year) || year < 1980 || year > 2100))
        throw new Error("Enter a valid year.");
      const cleaned: Subject[] = [];
      for (const s of subjects) {
        if (!s.name.trim()) continue;
        const marks = Number(s.marks);
        const max = Number(s.max);
        if (
          !Number.isFinite(marks) ||
          !Number.isFinite(max) ||
          max <= 0 ||
          marks < 0 ||
          marks > max
        ) {
          throw new Error(`Check the marks for ${s.name}.`);
        }
        cleaned.push({ name: s.name.trim().slice(0, 60), marks, max });
      }
      const { error } = await supabase.from("academic_records").insert({
        user_id: await uid(),
        level: form.level,
        board_or_university: form.board.trim(),
        institution: form.institution.trim(),
        stream: form.stream.trim(),
        year,
        score,
        score_type: form.scoreType,
        subjects: cleaned.map((s) => ({ ...s })),
      });
      if (error) throw new Error("The record could not be saved. Please try again.");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: recordsQuery.queryKey });
      setOpen(false);
      setSubjects([emptySubject]);
      setForm({ ...form, board: "", institution: "", stream: "", year: "", score: "" });
      toast.success("Record added.");
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("academic_records").delete().eq("id", id);
      if (error) throw new Error("The record could not be deleted.");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: recordsQuery.queryKey }),
    onError: (e) => toast.error(e.message),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    add.mutate();
  };
  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value }),
  });

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Academic records</h2>
        {!open ? (
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            <Plus /> Add record
          </Button>
        ) : null}
      </div>

      {records.length === 0 && !open ? (
        <p className="text-sm text-muted-foreground">
          No records yet. Add your 10th, Intermediate, Diploma, ITI or degree results.
        </p>
      ) : null}
      <ul className="space-y-2">
        {records.map((r) => (
          <li
            key={r.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 rounded-xl border border-border p-3"
          >
            <div className="min-w-0 text-sm">
              <p className="font-medium">
                {r.level}
                {r.stream ? ` · ${r.stream}` : ""}
                {r.year ? ` · ${r.year}` : ""}
              </p>
              <p className="text-muted-foreground">
                {[r.institution, r.board_or_university].filter(Boolean).join(", ") ||
                  "No institution entered"}
                {r.score !== null ? ` · ${r.score}${r.score_type === "cgpa" ? " CGPA" : "%"}` : ""}
              </p>
              {Array.isArray(r.subjects) && r.subjects.length > 0 ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  {r.subjects.length} subjects entered
                </p>
              ) : null}
            </div>
            <Button
              size="icon"
              variant="ghost"
              aria-label={`Delete ${r.level} record`}
              onClick={() => remove.mutate(r.id)}
            >
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>

      {open ? (
        <form onSubmit={submit} className="mt-4 space-y-4 rounded-xl bg-muted p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="level">Level</Label>
              <select id="level" className={selectClass} {...field("level")}>
                {RECORD_LEVELS.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stream">Group / branch</Label>
              <Input
                id="stream"
                maxLength={80}
                placeholder="e.g. MPC, CSE, Electrician"
                {...field("stream")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rec-institution">School / college</Label>
              <Input id="rec-institution" maxLength={150} {...field("institution")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="board">Board / university</Label>
              <Input id="board" maxLength={150} {...field("board")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="year">Year of passing</Label>
              <Input id="year" inputMode="numeric" placeholder="e.g. 2025" {...field("year")} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="score">Overall score</Label>
                <Input id="score" inputMode="decimal" {...field("score")} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="scoreType">Type</Label>
                <select id="scoreType" className={selectClass} {...field("scoreType")}>
                  <option value="percentage">Percentage</option>
                  <option value="cgpa">CGPA (out of 10)</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium">Subject marks (optional)</p>
            <div className="space-y-2">
              {subjects.map((s, i) => (
                <div key={i} className="grid grid-cols-[minmax(0,1fr)_4.5rem_4.5rem_auto] gap-2">
                  <Input
                    aria-label={`Subject ${i + 1} name`}
                    placeholder="Subject"
                    value={s.name}
                    onChange={(e) =>
                      setSubjects(
                        subjects.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)),
                      )
                    }
                  />
                  <Input
                    aria-label={`Subject ${i + 1} marks`}
                    placeholder="Marks"
                    inputMode="decimal"
                    value={s.marks}
                    onChange={(e) =>
                      setSubjects(
                        subjects.map((x, j) => (j === i ? { ...x, marks: e.target.value } : x)),
                      )
                    }
                  />
                  <Input
                    aria-label={`Subject ${i + 1} maximum marks`}
                    placeholder="Out of"
                    inputMode="decimal"
                    value={s.max}
                    onChange={(e) =>
                      setSubjects(
                        subjects.map((x, j) => (j === i ? { ...x, max: e.target.value } : x)),
                      )
                    }
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Remove subject ${i + 1}`}
                    onClick={() => setSubjects(subjects.filter((_, j) => j !== i))}
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="mt-2"
              onClick={() => setSubjects([...subjects, emptySubject])}
            >
              <Plus /> Add subject
            </Button>
          </div>

          <div className="flex gap-2">
            <Button type="submit" disabled={add.isPending}>
              Save record
            </Button>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : null}
    </section>
  );
}

function Privacy() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const removeAccount = useServerFn(deleteAccount);
  const [busy, setBusy] = useState(false);

  const exportData = async () => {
    setBusy(true);
    try {
      const id = await uid();
      const [profile, records, reports, steps, resume, chat, saved] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", id),
        supabase.from("academic_records").select("*").eq("user_id", id),
        supabase.from("ai_reports").select("*").eq("user_id", id),
        supabase.from("roadmap_steps").select("*").eq("user_id", id),
        supabase.from("resumes").select("*").eq("user_id", id),
        supabase.from("chat_messages").select("*").eq("user_id", id),
        supabase.from("saved_items").select("*").eq("user_id", id),
      ]);
      // A partial file would look complete, so stop if any part could not be read.
      if ([profile, records, reports, steps, resume, chat, saved].some((r) => r.error)) {
        throw new Error("export failed");
      }
      const all = {
        profile: profile.data,
        academic_records: records.data,
        ai_results: reports.data,
        roadmap_steps: steps.data,
        resume: resume.data,
        chat_messages: chat.data,
        saved_items: saved.data,
      };
      downloadBlob(
        new Blob([JSON.stringify(all, null, 2)], { type: "application/json" }),
        "pathfinder-my-data.json",
      );
    } catch {
      toast.error("Your data could not be downloaded. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const destroy = async () => {
    setBusy(true);
    const result = await removeAccount().catch(() => ({ ok: false }));
    if (!result.ok) {
      setBusy(false);
      toast.error("Your account could not be deleted. Please try again.");
      return;
    }
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/", replace: true });
  };

  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-lg font-semibold">Privacy</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Only you can see your profile, marks, results, resume and chat. Your phone number is never
        sent to the AI.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="outline" onClick={exportData} disabled={busy}>
          <Download /> Download my data
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" disabled={busy}>
              Delete my account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                This permanently removes your account and everything saved in it. It cannot be
                undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep my account</AlertDialogCancel>
              <AlertDialogAction onClick={destroy}>Delete everything</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </section>
  );
}
