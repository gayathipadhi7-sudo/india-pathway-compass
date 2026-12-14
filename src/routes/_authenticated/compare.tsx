import { Link, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageHeader } from "@/components/PageHeader";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import { comparableCareers, type Career } from "@/lib/plan";
import { reportQuery, savedQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/compare")({
  validateSearch: (s: Record<string, unknown>): { a?: string; b?: string } => {
    const out: { a?: string; b?: string } = {};
    const a = s["a"];
    const b = s["b"];
    if (typeof a === "string" && a) out.a = a.slice(0, 300);
    if (typeof b === "string" && b) out.b = b.slice(0, 300);
    return out;
  },
  head: () => ({
    meta: [{ title: "Compare careers — PathFinder AI" }, { name: "robots", content: "noindex" }],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(reportQuery("careers")),
      context.queryClient.ensureQueryData(savedQuery),
    ]),
  component: Compare,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const ROWS: { label: string; value: (c: Career) => string }[] = [
  { label: "Compatibility", value: (c) => `${Math.round(c.compatibility)}%` },
  { label: "Readiness today", value: (c) => `${Math.round(c.readiness)}%` },
  { label: "Why it suits you", value: (c) => c.why_match },
  { label: "Skills you already have", value: (c) => c.skills_you_have.join(", ") || "None yet" },
  { label: "Skills to build", value: (c) => c.skills_missing.join(", ") || "None" },
  { label: "Usual education", value: (c) => c.typical_education },
  { label: "First steps", value: (c) => c.first_steps.join("; ") },
];

function Compare() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: report } = useSuspenseQuery(reportQuery("careers"));
  const { data: saved } = useSuspenseQuery(savedQuery);
  const options = comparableCareers(report?.content.careers ?? [], saved);
  const first = options.find((c) => c.title === search.a);
  const second = options.find((c) => c.title === search.b);

  const choose = (side: "a" | "b", title: string) => {
    const other = side === "a" ? second : first;
    if (other && other.title !== title) {
      window.__lovableEvents?.track?.("project.careers_compared", {});
    }
    void navigate({ to: ".", search: (prev) => ({ ...prev, [side]: title }), replace: true });
  };

  const picker = (side: "a" | "b", label: string, chosen: Career | undefined) => (
    <div className="min-w-0">
      <Label htmlFor={`career-${side}`}>{label}</Label>
      <Select value={chosen?.title ?? ""} onValueChange={(v) => choose(side, v)}>
        <SelectTrigger id={`career-${side}`} className="mt-1.5 w-full">
          <SelectValue placeholder="Choose a career" />
        </SelectTrigger>
        <SelectContent>
          {options.map((c) => (
            <SelectItem key={c.title} value={c.title}>
              {c.title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <div>
      <PageHeader
        title="Compare careers"
        description="Put two of your career matches or saved favourites side by side to help you decide."
      />
      {options.length < 2 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
          <p className="mx-auto max-w-md text-sm text-muted-foreground">
            You need at least two career matches to compare.
          </p>
          <Button asChild className="mt-4">
            <Link to="/careers">Find matching careers</Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {picker("a", "First career", first)}
            {picker("b", "Second career", second)}
          </div>
          {first && second ? (
            <dl className="mt-6 space-y-3">
              {ROWS.map((row) => (
                <div key={row.label} className="rounded-xl border border-border bg-card p-4">
                  <dt className="text-sm font-semibold">{row.label}</dt>
                  <dd className="mt-2 grid grid-cols-2 gap-4 text-sm text-muted-foreground">
                    <span className="min-w-0 break-words">{row.value(first)}</span>
                    <span className="min-w-0 break-words">{row.value(second)}</span>
                  </dd>
                </div>
              ))}
              <p className="text-xs text-muted-foreground">
                Scores are AI estimates from your profile: guidance, not a guarantee.
              </p>
            </dl>
          ) : (
            <p className="mt-6 text-sm text-muted-foreground">
              Choose two careers to see them side by side.
            </p>
          )}
        </>
      )}
    </div>
  );
}
