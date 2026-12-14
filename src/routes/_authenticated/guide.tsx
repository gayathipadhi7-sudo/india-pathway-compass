import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";

export const Route = createFileRoute("/_authenticated/guide")({
  head: () => ({
    meta: [{ title: "How to use — PathFinder AI" }, { name: "robots", content: "noindex" }],
  }),
  component: Guide,
});

const STEPS = [
  {
    to: "/profile",
    title: "Fill in your profile and marks",
    text: "Every result is built from what you enter here. The more complete it is, the better your results fit you.",
  },
  {
    to: "/insights",
    title: "Get your analysis",
    text: "See your strengths, skills and how you are doing in each subject.",
  },
  {
    to: "/pathways",
    title: "See what you can study next",
    text: "Courses and routes open to you from your current stage, with eligibility and entrance exams.",
  },
  {
    to: "/careers",
    title: "Find careers that suit you",
    text: "Each career shows how well it fits and how ready you are today. Save the ones you like and compare any two.",
  },
  {
    to: "/roadmap",
    title: "Build a skill roadmap",
    text: "Pick one career and get the steps to close your skill gaps. Tick each step off as you finish it.",
  },
  {
    to: "/plan",
    title: "Open your career plan",
    text: "Your top careers, pathways and next steps on one page. Download it to keep or to discuss with a parent or teacher.",
  },
  {
    to: "/resume",
    title: "Create your resume",
    text: "Build it, get it reviewed and download it as a PDF when you start applying.",
  },
  {
    to: "/opportunities",
    title: "Search for internships and jobs",
    text: "Searches open on genuine job sites and official portals, where you apply directly.",
  },
  {
    to: "/interview",
    title: "Practise interviews",
    text: "Get likely questions for your role or course and feedback on your answers.",
  },
] as const;

const LATER = [
  "After each exam or term, add your new marks and refresh your analysis, pathways and careers so they stay up to date.",
  "When you learn a new skill, add it to your profile. Your readiness scores change when you refresh your careers.",
  "Changed your mind about your goal? Update it in your profile and build a new skill roadmap.",
  "Before applying anywhere, update your resume and practise a few interview questions for that role.",
  "Stuck on a decision at any point? Ask the career guide chat. It remembers your earlier conversation.",
];

function Guide() {
  return (
    <div>
      <PageHeader
        title="How to use PathFinder AI"
        description="Follow these steps in order the first time. Everything you do is saved to your account, so you can stop and continue later on any phone or computer."
      />
      <ol className="space-y-2">
        {STEPS.map((s, i) => (
          <li key={s.to}>
            <Link
              to={s.to}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-card p-4 hover:border-primary"
            >
              <span className="flex size-7 items-center justify-center rounded-full bg-saffron text-sm font-bold text-saffron-foreground">
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="block font-medium">{s.title}</span>
                <span className="block text-sm text-muted-foreground">{s.text}</span>
              </span>
              <ArrowRight className="size-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ol>

      <h2 className="mb-3 mt-8 text-lg font-semibold">Using it in the future</h2>
      <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
        {LATER.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-muted-foreground">
        Results are AI guidance based on your profile, not a guarantee. Always confirm eligibility,
        dates and fees on official websites.
      </p>
    </div>
  );
}
