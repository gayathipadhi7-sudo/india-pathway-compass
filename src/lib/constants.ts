export const STAGES = [
  { value: "after_10th", label: "Completed 10th", hint: "Choosing what to study next" },
  {
    value: "intermediate",
    label: "Intermediate (11th–12th)",
    hint: "MPC, BiPC, CEC, MEC, HEC and others",
  },
  { value: "diploma", label: "Diploma / Polytechnic", hint: "Engineering or other diploma" },
  { value: "iti", label: "ITI", hint: "Trade training" },
  { value: "undergraduate", label: "Undergraduate", hint: "B.Tech, B.Sc, B.Com, BA and others" },
  { value: "postgraduate", label: "Postgraduate", hint: "M.Tech, MBA, M.Sc and others" },
  {
    value: "graduate_job_seeker",
    label: "Graduate seeking a job",
    hint: "Finished studies, looking for work",
  },
] as const;

export function stageLabel(value: string): string {
  return STAGES.find((s) => s.value === value)?.label ?? value;
}

/** What to call the "course" field for each stage. */
export function courseLabel(stage: string): string {
  switch (stage) {
    case "after_10th":
      return "Board you studied under (e.g. SSC, CBSE, ICSE)";
    case "intermediate":
      return "Group / stream (e.g. MPC, BiPC, CEC)";
    case "diploma":
      return "Diploma branch (e.g. Mechanical, ECE)";
    case "iti":
      return "ITI trade (e.g. Electrician, Fitter)";
    case "graduate_job_seeker":
      return "Degree completed (e.g. B.Tech CSE, B.Com)";
    default:
      return "Course and branch (e.g. B.Tech CSE, MBA Finance)";
  }
}

export const RECORD_LEVELS = [
  "10th",
  "Intermediate / 12th",
  "Diploma",
  "ITI",
  "Undergraduate",
  "Postgraduate",
  "Other",
] as const;

export const STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
] as const;

export const INTEREST_SUGGESTIONS = [
  "Technology",
  "Medicine",
  "Teaching",
  "Business",
  "Design",
  "Government jobs",
  "Finance",
  "Agriculture",
  "Law",
  "Media",
  "Sports",
  "Research",
  "Defence",
  "Electronics",
  "Mechanical work",
  "Social service",
];
export const SKILL_SUGGESTIONS = [
  "Communication",
  "MS Excel",
  "Programming",
  "Typing",
  "Spoken English",
  "Maths",
  "Drawing",
  "Public speaking",
  "Problem solving",
  "Teamwork",
  "Python",
  "Accounting",
];
export const STRENGTH_SUGGESTIONS = [
  "Hard working",
  "Quick learner",
  "Creative",
  "Good with numbers",
  "Leadership",
  "Patient",
  "Practical",
  "Curious",
];
