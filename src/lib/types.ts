import type { TrackId } from "./tracks";

export type QuestionLevel = "junior" | "middle" | "senior";

export type QuestionType =
  | "theory"
  | "output"
  | "quiz"
  | "design"
  | "behavioral"
  | "english";

export type QuestionMeta = {
  id: string;
  track: TrackId;
  topic: string;
  section: string;
  topics: string[];
  level: QuestionLevel;
  type: QuestionType;
  mustKnow: boolean;
  question: string;
  tags: string[];
};

export type QuestionOption = {
  text: string;
  correct: boolean;
};

export type AnswerResult = "know" | "again" | "dont";

export type ReviewStatus = "learning" | "review" | "mastered";

export type SrsState = {
  reps: number;
  intervalDays: number;
  dueAt: number;
  lapses: number;
  lastResult?: AnswerResult;
  lastReviewedAt?: number;
  status: ReviewStatus;
  updatedAt: number;
};
