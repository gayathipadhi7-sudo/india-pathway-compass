import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { ReportSection } from "@/components/ReportSection";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import { recordsQuery, reportQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/insights")({
  head: () => ({
    meta: [{ title: "My analysis — PathFinder AI" }, { name: "robots", content: "noindex" }],
  }),
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(recordsQuery),
      queryClient.ensureQueryData(reportQuery("analysis")),
    ]),
  component: Insights,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const isSubject = (v: unknown): v is { name: string; marks: number; max: number } =>
  typeof v === "object" &&
  v !== null &&
  "name" in v &&
  "marks" in v &&
  "max" in v &&
  typeof v.name === "string" &&
  typeof v.marks === "number" &&
  typeof v.max === "number" &&
  v.max > 0;

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </div>
  );
}

function Insights() {
  const { data: records } = useSuspenseQuery(recordsQuery);

  // Bars are drawn on a 0–100 scale; a CGPA out of 10 is multiplied by 10 only to place the bar.
  const overall = records
    .filter((r) => r.score !== null)
    .map((r) => ({
      name: `${r.level}${r.year ? ` ${r.year}` : ""}`,
      value: r.score_type === "cgpa" ? Number(r.score) * 10 : Number(r.score),
      label: r.score_type === "cgpa" ? `${r.score} CGPA` : `${r.score}%`,
    }));
  const latestWithSubjects = [...records]
    .reverse()
    .find((r) => Array.isArray(r.subjects) && r.subjects.some(isSubject));
  const subjects = (Array.isArray(latestWithSubjects?.subjects) ? latestWithSubjects.subjects : [])
    .filter(isSubject)
    .map((s) => ({
      name: s.name,
      value: Math.round((s.marks / s.max) * 100),
      label: `${s.marks} / ${s.max}`,
    }));

  return (
    <div>
      <PageHeader
        title="My analysis"
        description="Your academic performance from the marks you entered, and an AI reading of your skills, strengths and interests."
      />

      <div className="mb-6 grid gap-5 lg:grid-cols-2">
        <Card title="Overall results">
          {overall.length > 0 ? (
            <Chart data={overall} />
          ) : (
            <Empty text="Add an academic record with an overall score to see this chart." />
          )}
        </Card>
        <Card
          title={latestWithSubjects ? `Subjects — ${latestWithSubjects.level}` : "Subject marks"}
        >
          {subjects.length > 0 ? (
            <Chart data={subjects} />
          ) : (
            <Empty text="Add subject marks to a record to see which subjects are strongest." />
          )}
        </Card>
      </div>

      <ReportSection
        kind="analysis"
        label="Analyse my profile"
        emptyText="Get an AI analysis of your academics, skills, strengths and interests. It reads your profile and every record you have added."
      >
        {(a) => (
          <div className="space-y-5">
            <Card title="Summary">
              <p className="text-sm">{a.summary}</p>
            </Card>
            <Card title="Academic performance">
              <p className="text-sm">{a.academic_summary}</p>
              {a.subject_performance.length > 0 ? (
                <ul className="mt-3 space-y-2 text-sm">
                  {a.subject_performance.map((s) => (
                    <li key={s.subject}>
                      <span className="font-medium">{s.subject}:</span> {s.observation}
                    </li>
                  ))}
                </ul>
              ) : null}
            </Card>
            <div className="grid gap-5 lg:grid-cols-2">
              <Card title="Strengths">
                <ul className="space-y-3 text-sm">
                  {a.strengths.map((s) => (
                    <li key={s.title}>
                      <p className="font-medium">{s.title}</p>
                      <p className="text-muted-foreground">{s.evidence}</p>
                    </li>
                  ))}
                </ul>
              </Card>
              <Card title="Skills">
                {a.skills_assessment.length > 0 ? (
                  <ul className="space-y-3 text-sm">
                    {a.skills_assessment.map((s) => (
                      <li key={s.skill}>
                        <div className="flex flex-wrap items-center gap-2 font-medium">
                          {s.skill} <Badge variant="secondary">{s.level}</Badge>
                        </div>
                        <p className="text-muted-foreground">{s.note}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Add skills to your profile to have them assessed.
                  </p>
                )}
              </Card>
            </div>
            <Card title="Interests">
              <p className="text-sm">{a.interests_insight}</p>
            </Card>
            <div className="grid gap-5 lg:grid-cols-2">
              <Card title="Areas to improve">
                <ul className="list-disc space-y-1.5 pl-5 text-sm">
                  {a.areas_to_improve.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </Card>
              <Card title="What to do next">
                <ul className="list-disc space-y-1.5 pl-5 text-sm">
                  {a.next_actions.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </Card>
            </div>
          </div>
        )}
      </ReportSection>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="text-sm text-muted-foreground">
      <p>{text}</p>
      <Button asChild size="sm" variant="outline" className="mt-3">
        <Link to="/profile">Add records</Link>
      </Button>
    </div>
  );
}

function Chart({ data }: { data: { name: string; value: number; label: string }[] }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11 }}
            interval={0}
            tickFormatter={(v: string) => (v.length > 10 ? `${v.slice(0, 9)}…` : v)}
          />
          <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
          <Tooltip
            formatter={(_v, _n, item) => [
              String((item.payload as { label: string }).label),
              "Score",
            ]}
          />
          <Bar dataKey="value" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
