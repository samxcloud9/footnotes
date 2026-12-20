/**
 * Footnotes* domain contracts.
 * These types are the ONLY shape the UI depends on. The backend (built separately) must return
 * data in these shapes through the FootnotesAdapter in src/services/adapter.ts.
 */

export type ISODate = string; // 'YYYY-MM-DD'
export type SourceKind =
  | "journal"
  | "calendar"
  | "expenses"
  | "activity"
  | "project-log"
  | "retro"
  | "other";
export type Confidence = "strong" | "moderate" | "thin";
export type InsightKind =
  "pattern" | "turning-point" | "blind-spot" | "win" | "drain";
export type Privacy = "shareable" | "private";

/** One numbered piece of supporting evidence. Shown behind an asterisk. */
export interface Evidence {
  id: string;
  sourceId: string;
  sourceName: string; // e.g. "calendar-2026.ics"
  sourceKind: SourceKind;
  date?: ISODate;
  /** Verbatim excerpt from the user's data. Never paraphrased by the UI. */
  excerpt: string;
  /** Where in the source this came from, e.g. "row 214" or "Mar 3 entry". */
  locator?: string;
  /** True when the excerpt touches an item the user marked private. */
  private?: boolean;
}

export interface Insight {
  id: string;
  kind: InsightKind;
  title: string; // the headline claim
  body: string; // 1-3 sentences of explanation
  months?: number[]; // 0-11, for timeline highlighting
  confidence: Confidence;
  /** Plain admission shown when evidence is thin. Required when confidence === 'thin'. */
  caveat?: string;
  evidence: Evidence[];
  /** Set after the user corrects or challenges the insight. */
  status?: "original" | "corrected" | "challenged" | "dismissed";
  userNote?: string;
}

export interface MonthSummary {
  month: number; // 0-11
  label: string; // 'Jan'
  energy: number | null; // 0-100, how energising the month looked
  load: number;
  recordCount?: number; // 0-100, how much was happening
  headline: string;
  footnote?: string; // the quieter thing that also happened
  evidenceIds?: string[];
}

export interface TimelineEvent {
  id: string;
  date: ISODate;
  title: string;
  kind: "milestone" | "turning-point" | "quiet-win" | "setback";
  evidenceIds?: string[];
}

export interface YearOverview {
  year: number;
  ownerName: string; // display name or team name
  mode: "individual" | "team";
  /** One-sentence "headline" version of the year (what people would say). */
  headline: string;
  /** The footnote version (what the evidence shows). */
  footnote: string;
  stats: { label: string; value: string; evidenceIds?: string[] }[];
  months: MonthSummary[];
  events: TimelineEvent[];
  sourcesUsed: number;
  generatedAt: string;
  evidence?: Evidence[];
  headlineIds?: string[];
  warning?: string; // ISO timestamp
}

/** Perception Gap: what the user believed vs what the evidence shows. */
export interface PerceptionGap {
  id: string;
  belief: string;
  /** Full finding (may be several sentences): set in body size. */
  finding: string;
  /** Short model-written verdict (the belief-test insight's title): safe for display type. */
  headline?: string;
  /** Plain admission about the evidence, shown separately. */
  caveat?: string;
  insightId: string;
}

export interface PlanItem {
  id: string;
  title: string;
  why: string; // tied to an insight
  insightId?: string;
  hoursPerWeek: number;
  category: "keep" | "start" | "stop" | "protect";
  quarter?: 1 | 2 | 3 | 4;
}

export interface NextYearPlan {
  year: number;
  intention: string;
  weeklyHoursAvailable: number;
  items: PlanItem[];
}

export interface StoryChapter {
  id: string;
  heading: string;
  body: string;
  insightIds: string[];
  privacy: Privacy;
}

export interface Story {
  title: string;
  dek: string;
  chapters: StoryChapter[];
  updatedAt: string;
}

export type ExportFormat = "png-card" | "pdf" | "markdown" | "link";
export interface ExportOptions {
  format: ExportFormat;
  includePrivate: false; // private chapters are NEVER exported; typed as literal false on purpose
  chapterIds: string[];
}

export interface Source {
  id: string;
  name: string;
  kind: SourceKind;
  sizeBytes: number;
  addedAt: string;
  status: "processing" | "ready" | "error";
  error?: string;
  itemCount?: number;
  /** User permissions for this source. */
  permissions: {
    useForInsights: boolean;
    allowInStory: boolean;
    allowQuotes: boolean;
  };
}

export interface PrivacySettings {
  retainDays: 0 | 7 | 30 | 365; // 0 = delete at end of session
  redactNames: boolean;
  redactAmounts: boolean;
  privateKeywords: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  evidence?: Evidence[]; // assistant answers carry their own footnotes
  confidence?: Confidence;
  createdAt: string;
}

export interface CorrectionInput {
  insightId: string;
  evidenceId?: string;
  type:
    | "wrong-fact"
    | "missing-context"
    | "wrong-conclusion"
    | "mark-private"
    | "remove-evidence";
  note: string;
}

export interface ChallengeResult {
  insight: Insight; // the revised (or defended) insight
  verdict: "revised" | "defended" | "withdrawn";
  explanation: string;
}

/** A fictional sample persona. It supplies RAW INPUT FILES only; all output comes from the real pipeline. */
export interface Persona {
  id: "founder" | "student" | "studio";
  name: string;
  role: string;
  blurb: string;
  mode: "individual" | "team";
}

export interface SampleFile {
  name: string;
  mime: string;
  content: string;
}

export interface ReviewProfile {
  name: string;
  mode: "individual" | "team";
  year: number;
}
