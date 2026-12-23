import { z } from "zod";
import { isValidSection, isValidTopic } from "./taxonomy";
import { TRACK_IDS, TRACKS, type TrackId } from "./tracks";

const urlSchema = z.string().url();

export const sourceSchema = z.object({
  title: z.string().min(2),
  url: urlSchema,
});

export const followUpSchema = z.object({
  q: z.string().min(5),
  a: z.string().min(15),
});

export const questionTranslationSchema = z.object({
  question: z.string().min(8),
  shortAnswer: z.string().min(30),
  answer: z.string().min(180),
  topic: z.string().min(2).optional(),
  pitfalls: z.array(z.string().min(10)).min(1),
  followUps: z.array(followUpSchema).min(1),
  options: z.array(z.string().min(1)).min(2).max(6).optional(),
  rubric: z.array(z.string().min(5)).optional(),
  tags: z.array(z.string().min(1)).min(2).optional(),
});

export type QuestionTranslation = z.infer<typeof questionTranslationSchema>;

export const questionSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "id must be kebab-case"),
    track: z.enum(TRACK_IDS as [string, ...string[]]),
    topic: z.string().min(2),
    /** Подтема внутри трека (см. TRACK_SECTIONS в taxonomy.ts). */
    section: z.string().min(2),
    /** Сквозные кураторские темы (см. CURATED_TOPICS в taxonomy.ts). */
    topics: z.array(z.string().min(2)).min(1),
    level: z.enum(["junior", "middle", "senior"]),
    type: z.enum(["theory", "output", "quiz", "design", "behavioral", "english"]),
    mustKnow: z.boolean(),
    question: z.string().min(8),
    shortAnswer: z.string().min(30),
    answer: z.string().min(180),
    pitfalls: z.array(z.string().min(10)).min(1),
    followUps: z.array(followUpSchema).min(1),
    code: z.string().optional(),
    options: z.array(z.string().min(1)).min(2).max(6).optional(),
    correctOption: z.number().int().min(0).optional(),
    rubric: z.array(z.string().min(5)).optional(),
    tags: z.array(z.string().min(1)).min(2),
    sources: z.array(sourceSchema).min(1),
    verifiedAt: z.string().regex(/^\d{4}-\d{2}$/),
    /** Английский перевод для переключателя RU/EN. */
    en: questionTranslationSchema.optional(),
  })
  .superRefine((value, ctx) => {
    const track = TRACKS.find((item) => item.id === value.track);
    if (track && !value.id.startsWith(track.prefix)) {
      ctx.addIssue({
        code: "custom",
        path: ["id"],
        message: `id must start with "${track.prefix}" for track "${track.id}"`,
      });
    }
    if (track && !isValidSection(track.id, value.section)) {
      ctx.addIssue({
        code: "custom",
        path: ["section"],
        message: `unknown section "${value.section}" for track "${track.id}"`,
      });
    }
    for (const topic of value.topics) {
      if (!isValidTopic(topic)) {
        ctx.addIssue({
          code: "custom",
          path: ["topics"],
          message: `unknown topic "${topic}"`,
        });
      }
    }
    if (value.options && value.options.length > 0) {
      if (value.correctOption === undefined) {
        ctx.addIssue({
          code: "custom",
          path: ["correctOption"],
          message: "correctOption is required when options are provided",
        });
      } else if (value.correctOption >= value.options.length) {
        ctx.addIssue({
          code: "custom",
          path: ["correctOption"],
          message: "correctOption is out of range",
        });
      }
    }
    if (value.type === "output" || value.type === "quiz" || value.type === "english") {
      if (!value.options || value.options.length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["options"],
          message: `options are required for type "${value.type}"`,
        });
      }
    }
    if (value.type === "output" && !value.code) {
      ctx.addIssue({
        code: "custom",
        path: ["code"],
        message: 'code is required for type "output"',
      });
    }
  });

export type Question = Omit<z.infer<typeof questionSchema>, "track"> & {
  track: TrackId;
};

export const taskKindSchema = z.enum([
  "js",
  "browser",
  "react",
  "html",
  "sql",
  "manual",
]);

export type TaskKind = z.infer<typeof taskKindSchema>;

export const taskTranslationSchema = z.object({
  title: z.string().min(5),
  summary: z.string().min(20),
  statement: z.string().min(40),
  explanation: z.string().min(40),
  hints: z.array(z.string().min(5)).min(1),
  checklist: z.array(z.string().min(3)).min(2).optional(),
});

export type TaskTranslation = z.infer<typeof taskTranslationSchema>;

export const taskSchema = z
  .object({
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    title: z.string().min(5),
    kind: taskKindSchema,
    level: z.enum(["middle", "senior"]),
    mustKnow: z.boolean(),
    topics: z.array(z.string().min(2)).min(1),
    summary: z.string().min(20),
    statement: z.string().min(40),
    starter: z.string().min(1),
    tests: z.string().optional(),
    fixture: z.string().optional(),
    seed: z.string().optional(),
    solution: z.string().min(1),
    explanation: z.string().min(40),
    hints: z.array(z.string().min(5)).min(1),
    checklist: z.array(z.string().min(3)).optional(),
    ordered: z.boolean().optional(),
    estimatedMinutes: z.number().int().min(3).max(120),
    tags: z.array(z.string().min(1)).min(1),
    verifiedAt: z.string().regex(/^\d{4}-\d{2}$/),
    en: taskTranslationSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.kind === "js" || value.kind === "browser" || value.kind === "react") {
      if (!value.tests) {
        ctx.addIssue({
          code: "custom",
          path: ["tests"],
          message: `tests are required for kind "${value.kind}"`,
        });
      }
    }
    if (value.kind === "react" && !value.tests) {
      ctx.addIssue({
        code: "custom",
        path: ["tests"],
        message: 'tests are required for kind "react"',
      });
    }
    if (value.kind === "sql") {
      if (!value.seed) {
        ctx.addIssue({
          code: "custom",
          path: ["seed"],
          message: 'seed is required for kind "sql"',
        });
      }
    }
    if (value.kind === "manual") {
      if (!value.checklist || value.checklist.length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["checklist"],
          message: 'checklist is required for kind "manual"',
        });
      }
    }
  });

export type Task = z.infer<typeof taskSchema>;

export const vocabEntrySchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  term: z.string().min(2),
  translation: z.string().min(2),
  partOfSpeech: z.string().min(2),
  definition: z.string().min(15),
  example: z.string().min(15),
  exampleTranslation: z.string().min(10),
  category: z.string().min(2),
  level: z.enum(["A2", "B1", "B2", "C1"]),
  tags: z.array(z.string().min(1)).min(1),
});

export type VocabEntry = z.infer<typeof vocabEntrySchema>;

export const phraseTranslationSchema = z.object({
  context: z.string().min(10),
});

export const phraseEntrySchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  phrase: z.string().min(5),
  translation: z.string().min(5),
  category: z.enum([
    "interview",
    "clarification",
    "explaining",
    "standup",
    "code-review",
    "smalltalk",
  ]),
  context: z.string().min(10),
  example: z.string().min(15),
  exampleTranslation: z.string().min(10),
  level: z.enum(["A2", "B1", "B2", "C1"]),
  en: phraseTranslationSchema.optional(),
});

export type PhraseEntry = z.infer<typeof phraseEntrySchema>;

export const diagnosticTranslationSchema = z.object({
  question: z.string().min(8),
  options: z.array(z.string().min(1)).min(2).max(6),
  explanation: z.string().min(60),
});

export type DiagnosticTranslation = z.infer<typeof diagnosticTranslationSchema>;

export const diagnosticQuestionSchema = z
  .object({
    id: z.string().regex(/^diag-[a-z0-9-]+$/),
    track: z.enum(TRACK_IDS as [string, ...string[]]),
    topic: z.string().min(2),
    level: z.enum(["junior", "middle", "senior"]),
    question: z.string().min(8),
    code: z.string().optional(),
    options: z.array(z.string().min(1)).min(2).max(6),
    correctOption: z.number().int().min(0),
    explanation: z.string().min(60),
    verifiedAt: z.string().regex(/^\d{4}-\d{2}$/),
    en: diagnosticTranslationSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.correctOption >= value.options.length) {
      ctx.addIssue({
        code: "custom",
        path: ["correctOption"],
        message: "correctOption is out of range",
      });
    }
  });

export type DiagnosticQuestion = Omit<
  z.infer<typeof diagnosticQuestionSchema>,
  "track"
> & { track: TrackId };

export const patternTranslationSchema = z.object({
  essence: z.string().min(30),
  problem: z.string().min(30),
  whenToUse: z.array(z.string().min(10)).min(2),
  whenNotToUse: z.array(z.string().min(10)).min(1),
});

export type PatternTranslation = z.infer<typeof patternTranslationSchema>;

export const patternSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().min(3),
  ru: z.string().min(3),
  category: z.enum(["creational", "structural", "behavioral", "architecture"]),
  essence: z.string().min(30),
  problem: z.string().min(30),
  whenToUse: z.array(z.string().min(10)).min(2),
  whenNotToUse: z.array(z.string().min(10)).min(1),
  code: z.string().min(20),
  language: z.enum(["ts", "tsx", "js", "sql", "text"]),
  relatedIds: z.array(z.string()).optional(),
  tags: z.array(z.string().min(1)).min(1),
  sources: z.array(sourceSchema).min(1),
  verifiedAt: z.string().regex(/^\d{4}-\d{2}$/),
  en: patternTranslationSchema.optional(),
});

export type Pattern = z.infer<typeof patternSchema>;
