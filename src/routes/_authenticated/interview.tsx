import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/PageHeader";
import { selectClass } from "@/components/ProfileFields";
import { GenerateButton, useGenerateReport } from "@/components/ReportSection";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import { evaluateAnswer } from "@/lib/ai.functions";
import { profileQuery, reportQuery } from "@/lib/queries";
import type { AnswerFeedback } from "@/lib/reports";

export const Route = createFileRoute("/_authenticated/interview")({
  head: () => ({
    meta: [{ title: "Interview practice — PathFinder AI" }, { name: "robots", content: "noindex" }],
  }),
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(profileQuery),
      queryClient.ensureQueryData(reportQuery("interview")),
    ]),
  component: Interview,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const TYPES = ["HR / general", "Technical", "Campus placement", "College admission interview"];

function Question({
  role,
  q,
  index,
}: {
  role: string;
  q: {
    question: string;
    category: string;
    what_interviewers_look_for: string;
    answer_tips: string;
  };
  index: number;
}) {
  const evaluate = useServerFn(evaluateAnswer);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const check = useMutation({
    mutationFn: () => evaluate({ data: { role, question: q.question, answer } }),
    onSuccess: (result) => {
      if (result.ok) {
        setFeedback(result.feedback);
        window.__lovableEvents?.track?.("project.interview_answer_checked", {});
      } else toast.error(result.error);
    },
    onError: () => toast.error("Something went wrong. Please try again."),
  });
  return (
    <li className="rounded-2xl border border-border bg-card p-5 text-sm">
      <div className="flex flex-wrap items-start gap-2">
        <p className="min-w-0 flex-1 text-base font-semibold">
          {index + 1}. {q.question}
        </p>
        <Badge variant="secondary">{q.category}</Badge>
      </div>
      <details className="mt-3">
        <summary className="cursor-pointer font-medium text-primary">Show tips</summary>
        <p className="mt-2">
          <span className="font-medium">What they look for:</span> {q.what_interviewers_look_for}
        </p>
        <p className="mt-1">
          <span className="font-medium">How to answer:</span> {q.answer_tips}
        </p>
      </details>
      <Textarea
        className="mt-3"
        rows={4}
        maxLength={4000}
        aria-label={`Your answer to question ${index + 1}`}
        placeholder="Type your practice answer here"
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
      />
      <Button
        size="sm"
        className="mt-2"
        disabled={check.isPending || answer.trim().length < 10}
        onClick={() => check.mutate()}
      >
        {check.isPending ? <Loader2 className="animate-spin" /> : null}
        {check.isPending ? "Checking…" : "Get feedback"}
      </Button>
      {feedback ? (
        <div className="mt-3 space-y-2 rounded-xl bg-muted p-4">
          <p className="font-semibold">
            Score: {Math.max(0, Math.min(10, Math.round(feedback.score)))} / 10
          </p>
          <p>{feedback.feedback}</p>
          {feedback.strengths.length > 0 ? (
            <p>
              <span className="font-medium">Good:</span> {feedback.strengths.join(" · ")}
            </p>
          ) : null}
          {feedback.improvements.length > 0 ? (
            <p>
              <span className="font-medium">Improve:</span> {feedback.improvements.join(" · ")}
            </p>
          ) : null}
          <p>
            <span className="font-medium">A stronger version:</span> {feedback.sample_answer}
          </p>
        </div>
      ) : null}
    </li>
  );
}

function Interview() {
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { data: report } = useSuspenseQuery(reportQuery("interview"));
  const [role, setRole] = useState(report?.content.role ?? profile.target_goal);
  const [type, setType] = useState(TYPES[0] ?? "");
  const generate = useGenerateReport("interview");

  return (
    <div>
      <PageHeader
        title="Interview practice"
        description="Get practice questions for your role, write your answers and receive feedback."
      />
      <div className="grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_auto] sm:items-end">
        <div className="space-y-1.5">
          <Label htmlFor="role">Role or course you are preparing for</Label>
          <Input
            id="role"
            maxLength={200}
            placeholder="e.g. Junior accountant"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="type">Interview type</Label>
          <select
            id="type"
            className={selectClass}
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <GenerateButton
          pending={generate.isPending}
          label={report ? "New questions" : "Get questions"}
          disabled={!role.trim()}
          onClick={() => generate.mutate({ target: role.trim(), interviewType: type })}
        />
      </div>

      {report ? (
        <>
          <p className="mb-3 mt-6 text-sm text-muted-foreground">
            {report.content.interview_type} questions for{" "}
            <span className="font-medium text-foreground">{report.content.role}</span>
          </p>
          <ol className="space-y-4">
            {report.content.questions.map((q, i) => (
              <Question key={report.id + i} role={report.content.role} q={q} index={i} />
            ))}
          </ol>
        </>
      ) : null}
    </div>
  );
}
