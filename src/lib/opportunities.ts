// PathFinder never lists vacancies itself. It only builds links to real job and internship
// sites, where the listings, employers and application pages are the site's own.
export type OpportunityType = "internship" | "job";
export interface OpportunityLink {
  portal: string;
  description: string;
  url: string;
  kind: "search" | "official";
}

const slug = (s: string) =>
  s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export function buildSearchLinks(roleInput: string, locationInput: string, type: OpportunityType): OpportunityLink[] {
  const role = roleInput.trim();
  const location = locationInput.trim();
  if (!role) return [];
  const q = encodeURIComponent(type === "internship" ? `${role} internship` : role);
  const loc = encodeURIComponent(location);
  const links: OpportunityLink[] = [
    {
      portal: "LinkedIn Jobs",
      description: "Listings posted by employers on LinkedIn.",
      url: `https://www.linkedin.com/jobs/search/?keywords=${q}${location ? `&location=${loc}` : "&location=India"}`,
      kind: "search",
    },
    {
      portal: "Indeed India",
      description: "Listings collected from company career pages and job boards.",
      url: `https://in.indeed.com/jobs?q=${q}${location ? `&l=${loc}` : ""}`,
      kind: "search",
    },
    {
      portal: "Google Jobs",
      description: "Google's job search, which links to the original posting.",
      url: `https://www.google.com/search?q=${encodeURIComponent(
        `${role} ${type === "internship" ? "internship" : "jobs"}${location ? ` in ${location}` : " in India"}`,
      )}&ibp=htl;jobs`,
      kind: "search",
    },
  ];
  if (type === "internship") {
    links.unshift({
      portal: "Internshala",
      description: "India's largest internship site for students.",
      url: `https://internshala.com/internships/keywords-${encodeURIComponent(role)}/`,
      kind: "search",
    });
  } else {
    links.unshift({
      portal: "Naukri",
      description: "One of India's largest job sites.",
      url: `https://www.naukri.com/${slug(role)}-jobs${location ? `-in-${slug(location)}` : ""}`,
      kind: "search",
    });
  }
  return links;
}

export const OFFICIAL_PORTALS: (OpportunityLink & { for: OpportunityType | "both" })[] = [
  { portal: "National Career Service (NCS)", description: "Government of India job portal with jobs, job fairs and career centres.", url: "https://www.ncs.gov.in/", kind: "official", for: "job" },
  { portal: "PM Internship Scheme", description: "Government internship scheme with top companies for young people.", url: "https://pminternship.mca.gov.in/", kind: "official", for: "internship" },
  { portal: "AICTE Internship Portal", description: "Internships for students of AICTE-approved colleges.", url: "https://internship.aicte-india.org/", kind: "official", for: "internship" },
  { portal: "Apprenticeship India", description: "Apprenticeships for ITI, diploma and other candidates.", url: "https://www.apprenticeshipindia.gov.in/", kind: "official", for: "both" },
  { portal: "NATS", description: "National Apprenticeship Training Scheme for diploma holders and graduates.", url: "https://nats.education.gov.in/", kind: "official", for: "both" },
  { portal: "Skill India Digital Hub", description: "Free government skill courses, plus jobs and apprenticeships.", url: "https://www.skillindiadigital.gov.in/", kind: "official", for: "both" },
  { portal: "Staff Selection Commission (SSC)", description: "Official notices for central government recruitment exams.", url: "https://ssc.gov.in/", kind: "official", for: "job" },
  { portal: "UPSC", description: "Official notices for civil services and other UPSC exams.", url: "https://upsc.gov.in/", kind: "official", for: "job" },
];

export const ALLOWED_HOSTS = [
  "www.linkedin.com", "in.indeed.com", "www.google.com", "internshala.com", "www.naukri.com",
  "www.ncs.gov.in", "pminternship.mca.gov.in", "internship.aicte-india.org", "www.apprenticeshipindia.gov.in",
  "nats.education.gov.in", "www.skillindiadigital.gov.in", "ssc.gov.in", "upsc.gov.in",
];
