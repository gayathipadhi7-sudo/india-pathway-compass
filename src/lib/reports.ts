// Shapes of the saved AI results. Shared by the server (which asks the AI for them) and the pages.
export interface AnalysisReport {
  summary: string;
  academic_summary: string;
  strengths: { title: string; evidence: string }[];
  interests_insight: string;
  skills_assessment: { skill: string; level: string; note: string }[];
  subject_performance: { subject: string; observation: string }[];
  areas_to_improve: string[];
  next_actions: string[];
}
export interface PathwaysReport {
  overview: string;
  pathways: {
    title: string;
    type: string;
    duration: string;
    eligibility: string;
    entrance_exams: string[];
    why_fit: string;
    leads_to: string[];
    considerations: string;
  }[];
}
export interface CareersReport {
  careers: {
    title: string;
    description: string;
    compatibility: number;
    readiness: number;
    why_match: string;
    required_skills: string[];
    skills_you_have: string[];
    skills_missing: string[];
    typical_education: string;
    first_steps: string[];
  }[];
}
export interface SkillGapReport {
  target: string;
  summary: string;
  gaps: { skill: string; importance: string; current_level: string; target_level: string }[];
  steps: { title: string; description: string; skill: string; duration: string }[];
}
export interface ResumeReviewReport {
  score: number;
  summary: string;
  strengths: string[];
  improvements: { section: string; issue: string; suggestion: string }[];
  missing_keywords: string[];
  rewritten_summary: string;
}
export interface InterviewReport {
  role: string;
  interview_type: string;
  questions: {
    question: string;
    category: string;
    what_interviewers_look_for: string;
    answer_tips: string;
  }[];
}
export interface AnswerFeedback {
  score: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
  sample_answer: string;
}
export interface ReportMap {
  analysis: AnalysisReport;
  pathways: PathwaysReport;
  careers: CareersReport;
  skill_gap: SkillGapReport;
  resume_review: ResumeReviewReport;
  interview: InterviewReport;
}
export type ReportKind = keyof ReportMap;
export const REPORT_KINDS = [
  "analysis",
  "pathways",
  "careers",
  "skill_gap",
  "resume_review",
  "interview",
] as const;

export interface Subject {
  name: string;
  marks: number;
  max: number;
}

export interface ResumeData {
  name: string;
  email: string;
  phone: string;
  location: string;
  links: string;
  summary: string;
  education: { title: string; place: string; period: string; details: string }[];
  experience: { title: string; place: string; period: string; details: string }[];
  projects: { title: string; details: string }[];
  skills: string[];
  achievements: string[];
}
export const EMPTY_RESUME: ResumeData = {
  name: "",
  email: "",
  phone: "",
  location: "",
  links: "",
  summary: "",
  education: [],
  experience: [],
  projects: [],
  skills: [],
  achievements: [],
};
