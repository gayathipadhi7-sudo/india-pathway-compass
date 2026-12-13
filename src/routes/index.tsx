import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  Briefcase,
  Compass,
  FileText,
  GraduationCap,
  LineChart,
  MessageCircle,
  Mic,
  Route as RouteIcon,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";

const TITLE = "PathFinder AI — education and career guidance for students in India";
const DESCRIPTION =
  "Tell PathFinder AI about your studies, skills and interests. Get study pathways, career matches, a skill roadmap, resume help and interview practice.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const FEATURES = [
  {
    icon: LineChart,
    title: "Know yourself",
    text: "An AI reading of your marks, skills, strengths and interests.",
  },
  {
    icon: GraduationCap,
    title: "What to study next",
    text: "Pathways that fit your stage: Intermediate, Diploma, ITI, degree or beyond.",
  },
  {
    icon: Compass,
    title: "Careers that suit you",
    text: "Career matches with a fit score and how ready you are today.",
  },
  {
    icon: RouteIcon,
    title: "A roadmap you can tick off",
    text: "See the skills you are missing and learn them step by step.",
  },
  {
    icon: Briefcase,
    title: "Real opportunities only",
    text: "Search links to genuine job and internship sites and official government portals.",
  },
  {
    icon: FileText,
    title: "Resume builder",
    text: "Build your resume, get an AI review and download it as a PDF.",
  },
  {
    icon: Mic,
    title: "Interview practice",
    text: "Practice questions for your role, with feedback on your answers.",
  },
  {
    icon: MessageCircle,
    title: "Career guide chat",
    text: "Ask anything about studies and careers, any time.",
  },
];

const STAGES = [
  "After 10th",
  "Intermediate",
  "Diploma",
  "ITI",
  "Undergraduate",
  "Postgraduate",
  "Job seekers",
];

function Index() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
  }, []);
  const cta = signedIn ? (
    <Button asChild size="lg">
      <Link to="/dashboard">
        Open my dashboard <ArrowRight />
      </Link>
    </Button>
  ) : (
    <Button asChild size="lg">
      <Link to="/auth">
        Start free <ArrowRight />
      </Link>
    </Button>
  );
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-8">
        <Logo />
        <Button asChild variant="outline" size="sm">
          {signedIn ? <Link to="/dashboard">Dashboard</Link> : <Link to="/auth">Sign in</Link>}
        </Button>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 pb-14 pt-10 sm:px-8 sm:pt-20">
          <p className="inline-block rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
            For students across India
          </p>
          <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-[1.05] sm:text-6xl">
            Not sure what comes next? <span className="text-primary">Find your path.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
            PathFinder AI studies your marks, skills and interests, then helps you choose what to
            study, which career fits and how to get there.
          </p>
          <div className="mt-8">{cta}</div>
          <ul className="mt-10 flex flex-wrap gap-2">
            {STAGES.map((s) => (
              <li key={s} className="rounded-full border border-border bg-card px-3 py-1 text-sm">
                {s}
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-sidebar py-14 text-sidebar-foreground">
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <h2 className="text-2xl font-bold sm:text-3xl">Everything in one place</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-2xl bg-sidebar-accent p-5">
                  <Icon className="size-6 text-saffron" />
                  <h3 className="mt-3 font-semibold">{title}</h3>
                  <p className="mt-1 text-sm text-sidebar-foreground/75">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-8">
          <div className="grid gap-6 sm:grid-cols-3">
            {[
              [
                "1",
                "Create your profile",
                "Answer a few questions about your studies, interests and goals.",
              ],
              [
                "2",
                "Get your guidance",
                "The AI builds your analysis, pathways, career matches and roadmap.",
              ],
              [
                "3",
                "Track your progress",
                "Everything is saved to your account, so you can pick up where you left off.",
              ],
            ].map(([n, title, text]) => (
              <div key={n} className="rounded-2xl border border-border bg-card p-6">
                <span className="flex size-9 items-center justify-center rounded-full bg-saffron font-display font-bold text-saffron-foreground">
                  {n}
                </span>
                <h3 className="mt-4 text-lg font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
          <div className="mt-10">{cta}</div>
        </section>
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        PathFinder AI gives guidance, not guarantees. Always confirm admissions and job details on
        official websites.
      </footer>
    </div>
  );
}
