/**
 * FootnotesAdapter — the single seam between the Footnotes* UI and the backend.
 *
 * The UI never calls fetch() or an AI SDK directly. Production uses createHttpAdapter()
 * (src/services/httpAdapter.ts), which talks to YOUR server; the server holds the model API key.
 * Every insight, answer, plan, story and perception gap shown in the UI must come from a real
 * model call made by the backend. The frontend ships NO pre-written output.
 *
 * Every method may throw an AdapterError. Screens show an inline, recoverable message.
 */
import type {
  ChallengeResult,
  ChatMessage,
  CorrectionInput,
  ExportOptions,
  Insight,
  NextYearPlan,
  PerceptionGap,
  PrivacySettings,
  Source,
  Story,
  YearOverview,
} from "../types/domain";

export interface EngineHealth {
  /** ready = model reachable; missing-key = server has no API key; unreachable = backend down. */
  ai: "ready" | "configured" | "missing-key" | "unreachable";
  model?: string;
  message?: string;
}

export interface AnalysisResult {
  insights: number;
  months: number;
  /** Plain admission from the model when the sources are too thin to say much. */
  warning?: string;
}

export interface FootnotesAdapter {
  health(): Promise<EngineHealth>;
  getProfile(): Promise<import("../types/domain").ReviewProfile>;
  saveProfile(
    profile: import("../types/domain").ReviewProfile,
  ): Promise<import("../types/domain").ReviewProfile>;
  getBackup(): Promise<unknown>;
  restoreBackup(snapshot: unknown): Promise<{ restored: number }>;

  // ── Analysis ─────────────────────────────────────────────────────
  /** Runs the AI pipeline over all sources the user allowed. Call after uploads or permission changes. */
  runAnalysis(): Promise<AnalysisResult>;
  getYear(): Promise<YearOverview | null>; // null = not analysed yet
  getInsights(): Promise<Insight[]>;
  getPerceptionGaps(): Promise<PerceptionGap[]>;
  /** The user states a belief about their year; the model tests it against the evidence. */
  testBelief(belief: string): Promise<PerceptionGap>;
  submitCorrection(input: CorrectionInput): Promise<Insight>;
  challengeInsight(
    insightId: string,
    argument: string,
  ): Promise<ChallengeResult>;

  // ── Assistant ─────────────────────────────────────────────────────
  /** `onToken` is optional streaming; a non-streaming backend can ignore it. */
  ask(
    history: ChatMessage[],
    question: string,
    onToken?: (chunk: string) => void,
  ): Promise<ChatMessage>;

  // ── Next year ────────────────────────────────────────────────────
  getPlan(): Promise<NextYearPlan | null>; // null = not drafted yet
  generatePlan(input: {
    weeklyHoursAvailable: number;
    intention?: string;
  }): Promise<NextYearPlan>;
  savePlan(plan: NextYearPlan): Promise<NextYearPlan>;

  // ── Story ────────────────────────────────────────────────────────
  getStory(): Promise<Story | null>; // null = not written yet
  generateStory(input: { tone: "warm" | "plain" | "bold" }): Promise<Story>;
  saveStory(story: Story): Promise<Story>;
  /** The server must also exclude every private chapter and private evidence. */
  exportStory(
    options: ExportOptions,
  ): Promise<{ url?: string; blob?: Blob; filename: string }>;

  // ── Sources ──────────────────────────────────────────────────────
  listSources(): Promise<Source[]>;
  uploadSource(file: File, onProgress?: (pct: number) => void): Promise<Source>;
  updateSourcePermissions(
    id: string,
    permissions: Source["permissions"],
  ): Promise<Source>;
  removeSource(id: string): Promise<void>;

  // ── Privacy / Trust Centre ───────────────────────────────────────
  getPrivacy(): Promise<PrivacySettings>;
  savePrivacy(settings: PrivacySettings): Promise<PrivacySettings>;
  deleteAllData(): Promise<void>;
}

export class AdapterError extends Error {
  constructor(
    message: string,
    public status?: number,
    public code?:
      "missing-key" | "rate-limited" | "unreachable" | "invalid" | "unknown",
  ) {
    super(message);
  }
}
