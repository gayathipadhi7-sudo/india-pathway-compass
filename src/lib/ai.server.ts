import {
  GatewayError,
  PaymentRequiredError,
  RateLimitError,
  streamResponse,
} from "@lovable.dev/ai-gateway";
import type { Tables } from "@/integrations/supabase/types";
import type { ReportKind } from "./reports";

export const BASE_RULES = `You are PathFinder AI, an education and career guidance assistant for students in India (after 10th, Intermediate, Diploma, ITI, undergraduate, postgraduate, and graduates seeking work).
Rules:
- Base everything on the student's own data given below. If the data is thin, say what is missing instead of guessing.
- Never invent job vacancies, hiring companies, salary figures, cut-off marks, fees, dates or web links.
- Only name exams, courses, boards and qualifications that really exist in India.
- Scores you give are your own estimates from the student's data, not facts.
- Write in simple, encouraging English that a 16-year-old can follow.`;

type Schema = Record<string, unknown>;
const str = { type: "string" };
const int = { type: "integer" };
const arr = (items: Schema): Schema => ({ type: "array", items });
const obj = (properties: Record<string, Schema>): Schema => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

export const REPORT_SPECS: Record<ReportKind, { name: string; schema: Schema; task: string }> = {
  analysis: {
    name: "student_analysis",
    task: "Analyse this student's academics, skills, strengths and interests. For subject_performance, comment only on subjects present in their records (empty list if none). Give 3-6 strengths, each with evidence from the data, and 3-5 next_actions.",
    schema: obj({
      summary: str,
      academic_summary: str,
      strengths: arr(obj({ title: str, evidence: str })),
      interests_insight: str,
      skills_assessment: arr(
        obj({
          skill: str,
          level: { type: "string", enum: ["Beginner", "Intermediate", "Advanced"] },
          note: str,
        }),
      ),
      subject_performance: arr(obj({ subject: str, observation: str })),
      areas_to_improve: arr(str),
      next_actions: arr(str),
    }),
  },
  pathways: {
    name: "education_pathways",
    task: "Recommend 4-6 education pathways this student can realistically take next from their current stage (for example Intermediate groups, Diploma, ITI trades, degrees, lateral entry, postgraduate courses, certifications, or competitive exam preparation). 'type' is a short label such as Degree, Diploma, ITI, Certification, Competitive exam. List real entrance exams only where they apply, otherwise an empty list. Order by best fit.",
    schema: obj({
      overview: str,
      pathways: arr(
        obj({
          title: str,
          type: str,
          duration: str,
          eligibility: str,
          entrance_exams: arr(str),
          why_fit: str,
          leads_to: arr(str),
          considerations: str,
        }),
      ),
    }),
  },
  careers: {
    name: "career_recommendations",
    task: "Recommend 5 careers for this student, best match first. compatibility (0-100) is how well the career fits their interests, strengths and academics. readiness (0-100) is how prepared they are today, given their stage, skills and records. skills_you_have must come only from the student's listed skills. Do not mention salaries or specific employers.",
    schema: obj({
      careers: arr(
        obj({
          title: str,
          description: str,
          compatibility: int,
          readiness: int,
          why_match: str,
          required_skills: arr(str),
          skills_you_have: arr(str),
          skills_missing: arr(str),
          typical_education: str,
          first_steps: arr(str),
        }),
      ),
    }),
  },
  skill_gap: {
    name: "skill_gap_roadmap",
    task: "Compare the student's current skills with what the target below needs. List the gaps, then give a learning roadmap of 6-10 ordered steps, each small enough to finish and tick off. 'duration' is a rough time such as '2 weeks'. Describe what to learn and how to practise; do not include web links.",
    schema: obj({
      target: str,
      summary: str,
      gaps: arr(
        obj({
          skill: str,
          importance: { type: "string", enum: ["High", "Medium", "Low"] },
          current_level: str,
          target_level: str,
        }),
      ),
      steps: arr(obj({ title: str, description: str, skill: str, duration: str })),
    }),
  },
  resume_review: {
    name: "resume_review",
    task: "Review the student's resume below as a recruiter in India would. score is 0-100. Point to specific sections. rewritten_summary is an improved profile summary using only facts in the resume.",
    schema: obj({
      score: int,
      summary: str,
      strengths: arr(str),
      improvements: arr(obj({ section: str, issue: str, suggestion: str })),
      missing_keywords: arr(str),
      rewritten_summary: str,
    }),
  },
  interview: {
    name: "interview_questions",
    task: "Write 8 interview practice questions for the role or course and interview type below, suited to this student's level. Mix categories (for example Introduction, Technical, Behavioural, Situational).",
    schema: obj({
      role: str,
      interview_type: str,
      questions: arr(
        obj({ question: str, category: str, what_interviewers_look_for: str, answer_tips: str }),
      ),
    }),
  },
};

export const FEEDBACK_SPEC = {
  name: "answer_feedback",
  schema: obj({
    score: int,
    feedback: str,
    strengths: arr(str),
    improvements: arr(str),
    sample_answer: str,
  }),
};

export function studentContext(
  profile: Tables<"profiles">,
  records: Tables<"academic_records">[],
): string {
  const {
    id: _id,
    created_at: _c,
    updated_at: _u,
    phone: _p,
    onboarding_completed: _o,
    ...p
  } = profile;
  const r = records.map(({ id: _i, user_id: _uid, created_at: _cr, ...rest }) => rest);
  return `Student profile:\n${JSON.stringify(p)}\n\nAcademic records:\n${JSON.stringify(r)}`;
}

/** Runs one structured AI request to its end and returns the parsed result. */
export async function runJson(
  name: string,
  schema: Schema,
  instructions: string,
  input: string,
): Promise<unknown> {
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions,
    input,
    reasoning: { effort: "low" },
    text: { format: { type: "json_schema", name, schema, strict: true } },
  });
  let text = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
  }
  return JSON.parse(text);
}

export function aiErrorMessage(error: unknown): string {
  if (error instanceof GatewayError) {
    console.error("[ai]", error.code, error.httpStatus, error.ids);
  } else {
    console.error("[ai]", error);
  }
  if (error instanceof PaymentRequiredError)
    return "The AI allowance for this app has run out. Please try again later.";
  if (error instanceof RateLimitError)
    return "The AI is busy right now. Please try again in a minute.";
  return "The AI could not finish this request. Please try again.";
}
