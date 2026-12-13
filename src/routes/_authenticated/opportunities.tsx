import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/PageHeader";
import { selectClass } from "@/components/ProfileFields";
import { RouteError, RouteNotFound } from "@/components/RouteStates";
import {
  OFFICIAL_PORTALS,
  buildSearchLinks,
  type OpportunityLink,
  type OpportunityType,
} from "@/lib/opportunities";
import { profileQuery, reportQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/opportunities")({
  validateSearch: (s: Record<string, unknown>): { role?: string } => {
    const r = s["role"];
    return typeof r === "string" && r.trim() ? { role: r.slice(0, 120) } : {};
  },
  head: () => ({
    meta: [{ title: "Opportunities — PathFinder AI" }, { name: "robots", content: "noindex" }],
  }),
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(profileQuery),
      queryClient.ensureQueryData(reportQuery("careers")),
    ]),
  component: Opportunities,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function LinkCard({ link }: { link: OpportunityLink }) {
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() =>
        // The site name and link type only; never the role or place the student searched for.
        window.__lovableEvents?.track?.("project.opportunity_link_opened", {
          portal: link.portal,
          link_kind: link.kind,
        })
      }
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-card p-4 hover:border-primary"
    >
      <span className="min-w-0">
        <span className="block font-medium">{link.portal}</span>
        <span className="block text-sm text-muted-foreground">{link.description}</span>
        <span className="block truncate text-xs text-primary">{new URL(link.url).host}</span>
      </span>
      <ExternalLink className="size-4 text-muted-foreground" />
    </a>
  );
}

function Opportunities() {
  const search = Route.useSearch();
  const { data: profile } = useSuspenseQuery(profileQuery);
  const { data: careers } = useSuspenseQuery(reportQuery("careers"));
  const [role, setRole] = useState(search.role ?? "");
  const [location, setLocation] = useState(profile.preferred_locations[0] ?? profile.city);
  const [type, setType] = useState<OpportunityType>(
    profile.education_stage === "graduate_job_seeker" ? "job" : "internship",
  );
  const [links, setLinks] = useState(() => buildSearchLinks(search.role ?? "", location, type));

  const suggestions = careers?.content.careers.map((c) => c.title) ?? [];
  const run = (r: string, source: "typed" | "career_match") => {
    const found = buildSearchLinks(r, location, type);
    setLinks(found);
    if (found.length > 0) {
      window.__lovableEvents?.track?.("project.opportunity_search", {
        opportunity_type: type,
        source,
      });
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    run(role, "typed");
  };

  return (
    <div>
      <PageHeader
        title="Opportunities"
        description="Search live internships and jobs on genuine job sites and official government portals."
      />

      <p className="mb-5 flex gap-2 rounded-2xl bg-secondary p-4 text-sm text-secondary-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" />
        <span>
          PathFinder AI never shows made-up vacancies. Each link opens a live search on the real
          site, where you see current openings and apply on the employer's own page. Never pay
          anyone for a job or internship offer.
        </span>
      </p>

      <form
        onSubmit={submit}
        className="grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,1fr)_auto] sm:items-end"
      >
        <div className="space-y-1.5">
          <Label htmlFor="role">Role or field</Label>
          <Input
            id="role"
            required
            maxLength={120}
            placeholder="e.g. Web developer"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="location">Location (optional)</Label>
          <Input
            id="location"
            maxLength={80}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="type">Looking for</Label>
          <select
            id="type"
            className={selectClass}
            value={type}
            onChange={(e) => setType(e.target.value === "job" ? "job" : "internship")}
          >
            <option value="internship">Internship</option>
            <option value="job">Job</option>
          </select>
        </div>
        <Button type="submit">Search</Button>
      </form>

      {suggestions.length > 0 ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-sm">
          <span className="text-muted-foreground">From your career matches:</span>
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              className="rounded-full border border-border bg-card px-3 py-1 hover:border-primary"
              onClick={() => {
                setRole(s);
                run(s, "career_match");
              }}
            >
              {s}
            </button>
          ))}
        </div>
      ) : null}

      {links.length > 0 ? (
        <section className="mt-6">
          <h2 className="mb-3 text-lg font-semibold">Live searches for your role</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {links.map((l) => (
              <LinkCard key={l.portal} link={l} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">Official government portals</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {OFFICIAL_PORTALS.filter((p) => p.for === "both" || p.for === type).map((p) => (
            <LinkCard key={p.portal} link={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
