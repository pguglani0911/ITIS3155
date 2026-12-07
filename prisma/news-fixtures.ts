// Fictional development news posts. Timestamps are stored as "minutes before
// seeding" so the feed never looks stale after a re-seed. URLs are placeholders
// on example.com; replace them (or ingest real articles) for production data.
import type { Interest } from "../src/data.ts"

export type NewsFixture = {
  id: string
  source: "Company" | "Employee" | "Student" | "School"
  authorName: string
  byline: string
  initials: string
  /** Company name that must already be seeded, when the post is company-authored. */
  company?: string
  minutesAgo: number
  title: string
  summary: string
  body: string
  url: string
  callout?: string
  reactions: number
  rating?: number
  interests: Interest[]
}

export const newsFixtures: NewsFixture[] = [
  {
    id: "news-1",
    source: "Company",
    authorName: "HelixNova",
    byline: "Pipeline Engineering",
    initials: "HN",
    company: "HelixNova",
    minutesAgo: 38,
    title: "A new pathogen-surveillance pipeline is entering development",
    summary: "HelixNova is starting a semester-long pathogen-surveillance pipeline build and will open three paid student contributor roles.",
    body: "Our pipeline team is beginning a semester-long build to help public-health partners compare genomic samples faster. We will be opening three paid student contributor roles focused on Python quality checks, Nextflow workflows, and clear technical documentation.",
    url: "https://example.com/skillsync/news/news-1",
    callout: "Student contributor applications open Monday",
    reactions: 42,
    interests: ["Bioinformatics", "Data Engineering"],
  },
  {
    id: "news-2",
    source: "Employee",
    authorName: "Priya Shah",
    byline: "Bioinformatics Engineer at HelixNova",
    initials: "PS",
    minutesAgo: 120,
    title: "What surprised me most about joining a genomics pipeline team",
    summary: "A bioinformatics engineer describes the mentorship, code-review culture and release-week pace on a genomics pipeline team.",
    body: "The best part has been the amount of mentorship. New engineers pair on code reviews and are encouraged to ask why a workflow exists, not just how to run it. Release weeks can move quickly, but the team is thoughtful about planning and protecting focus time.",
    url: "https://example.com/skillsync/news/news-2",
    reactions: 31,
    rating: 4,
    interests: ["Bioinformatics"],
  },
  {
    id: "news-3",
    source: "School",
    authorName: "College of Computing & Informatics",
    byline: "Experiential Learning Office",
    initials: "CCI",
    minutesAgo: 240,
    title: "Spring applied-computing project showcase announced",
    summary: "The College of Computing & Informatics is accepting student proposals for its spring applied-computing project showcase.",
    body: "Student teams can now propose projects for the spring showcase. Faculty mentors are especially interested in health-data visualization, responsible machine learning, and reproducible research tools. Proposals are welcome from individuals or teams of up to four.",
    url: "https://example.com/skillsync/news/news-3",
    callout: "Proposals are open now",
    reactions: 27,
    interests: ["Health-tech", "Machine Learning"],
  },
  {
    id: "news-4",
    source: "Student",
    authorName: "Maya Chen",
    byline: "CS junior · Data Engineering",
    initials: "MC",
    minutesAgo: 1500,
    title: "What I learned migrating a student lab dataset to a lakehouse",
    summary: "A junior shares what migrating a student lab dataset to a lakehouse taught her about data contracts and validation rules.",
    body: "I expected the hard part to be writing transformations. It was actually defining what every column meant and agreeing on validation rules. The project gave me a much better understanding of SQL, Delta tables, and why data contracts matter.",
    url: "https://example.com/skillsync/news/news-4",
    reactions: 54,
    interests: ["Data Engineering"],
  },
  {
    id: "news-5",
    source: "Company",
    authorName: "Genomara Labs",
    byline: "Computational Research",
    initials: "GL",
    company: "Genomara Labs",
    minutesAgo: 1560,
    title: "We are expanding our rare-disease ML fellowship",
    summary: "Genomara Labs is expanding its rare-disease ML fellowship to six undergraduate researchers next summer.",
    body: "Next summer's fellowship will include six undergraduate researchers working alongside computational scientists. Fellows will benchmark variant-prioritization models, document evaluation choices, and present findings to clinical collaborators.",
    url: "https://example.com/skillsync/news/news-5",
    callout: "Applications launch next month",
    reactions: 68,
    interests: ["Machine Learning", "Bioinformatics"],
  },
  {
    id: "news-6",
    source: "Employee",
    authorName: "Elena Torres",
    byline: "Data Analyst at Cascade Health Analytics",
    initials: "ET",
    minutesAgo: 2880,
    title: "A supportive first role for someone entering health analytics",
    summary: "A health-analytics analyst describes a structured, documentation-heavy first role with a clear ramp-up plan.",
    body: "My manager gave me a clear ramp-up plan and time to complete privacy training before touching study data. The work is structured and documentation-heavy, which I enjoy. During reporting deadlines the pace can be intense, but expectations are communicated early.",
    url: "https://example.com/skillsync/news/news-6",
    reactions: 19,
    rating: 4,
    interests: ["Health-tech", "Data Engineering"],
  },
  {
    id: "news-7",
    source: "Company",
    authorName: "Northwind Cloud",
    byline: "Research Platform Team",
    initials: "NC",
    company: "Northwind Cloud",
    minutesAgo: 4320,
    title: "University research sandbox reaches general availability",
    summary: "Northwind Cloud's university research sandbox is generally available and the team is recruiting campus ambassadors.",
    body: "Our new cloud sandbox gives student research teams a secure place to learn IAM, storage, and cost monitoring with realistic datasets. We are also recruiting campus ambassadors to develop onboarding guides and lead introductory workshops.",
    url: "https://example.com/skillsync/news/news-7",
    callout: "Campus ambassador interest form is now live",
    reactions: 36,
    interests: ["Cloud & Security"],
  },
  {
    id: "news-8",
    source: "Student",
    authorName: "Noah Williams",
    byline: "Bioinformatics concentration · Senior",
    initials: "NW",
    minutesAgo: 5760,
    title: "My capstone team published our first reproducible workflow",
    summary: "A capstone team turned manual sequence-analysis steps into a reproducible, containerized Nextflow pipeline.",
    body: "We turned a collection of manual sequence-analysis steps into a containerized Nextflow pipeline. Getting the same result on every teammate's machine felt like a small miracle. I shared our checklist and starter repository with the student bioinformatics club.",
    url: "https://example.com/skillsync/news/news-8",
    reactions: 73,
    interests: ["Bioinformatics", "Cloud & Security"],
  },
  {
    id: "news-9",
    source: "Employee",
    authorName: "Marcus Lee",
    byline: "Platform Engineer at Meridian Biosciences",
    initials: "ML",
    minutesAgo: 7200,
    title: "Why I have stayed on Meridian's data platform team",
    summary: "A platform engineer explains why he has stayed on Meridian's data team despite legacy systems and shifting priorities.",
    body: "Scientists and engineers work closely here, and junior teammates get meaningful ownership. The legacy systems can be challenging and priorities occasionally shift, but leaders are transparent about tradeoffs and invest in tools that reduce repetitive work.",
    url: "https://example.com/skillsync/news/news-9",
    reactions: 22,
    rating: 4,
    interests: ["Data Engineering", "Health-tech"],
  },
  {
    id: "news-10",
    source: "School",
    authorName: "CCI Career Services",
    byline: "Student Success",
    initials: "CS",
    minutesAgo: 10080,
    title: "Five employers join the fall technology co-op forum",
    summary: "Five employers will host small-group conversations about early-career projects at the fall technology co-op forum.",
    body: "HelixNova, Genomara Labs, Cascade Health Analytics, Northwind Cloud, and Meridian Biosciences will host small-group conversations about early-career projects. Students can bring a résumé, but the event is designed for exploration rather than formal interviews.",
    url: "https://example.com/skillsync/news/news-10",
    callout: "Thursday · 4:00 PM · Innovation Hall",
    reactions: 47,
    interests: ["Bioinformatics", "Data Engineering", "Health-tech", "Machine Learning", "Cloud & Security"],
  },
]
