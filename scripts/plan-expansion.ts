import fs from "node:fs";
import path from "node:path";
import { TRACK_SECTIONS, topicsForQuestion } from "../src/lib/taxonomy";
import { TRACKS, type TrackId } from "../src/lib/tracks";

type Grade = "junior" | "middle" | "senior";
type RawQuestion = { id: string; track: TrackId; section: string; level: Grade };

const WAVES: Array<{ wave: number; title: string; tracks: TrackId[] }> = [
  {
    wave: 1,
    title: "Ядро: JavaScript, TypeScript, React, Next.js",
    tracks: ["javascript", "typescript", "react", "nextjs"],
  },
  {
    wave: 2,
    title: "Платформа: Браузер, Tailwind/CSS, Node.js, Backend",
    tracks: ["browser", "tailwind", "nodejs", "backend"],
  },
  {
    wave: 3,
    title: "Данные и архитектура: Базы данных, Архитектура, System design, Инженерия",
    tracks: ["databases", "architecture", "system-design", "engineering"],
  },
  {
    wave: 4,
    title: "English for IT и Behavioral",
    tracks: ["english", "behavioral"],
  },
];

const GRADES: Grade[] = ["junior", "middle", "senior"];

function targetForTrack(track: TrackId): number {
  return track === "behavioral" ? 40 : 100;
}

function gradeGoals(track: TrackId, existing: Record<Grade, number>): Record<Grade, number> {
  if (track === "behavioral") return { junior: 8, middle: 16, senior: 16 };
  if (track === "english") return { junior: 25, middle: 38, senior: 37 };
  const middle = Math.max(40, existing.middle);
  return { junior: 20, middle, senior: targetForTrack(track) - 20 - middle };
}

function readQuestions(): RawQuestion[] {
  const root = path.join(process.cwd(), "content", "questions");
  const out: RawQuestion[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && entry.name.endsWith(".json")) {
        out.push(...(JSON.parse(fs.readFileSync(full, "utf8")) as RawQuestion[]));
      }
    }
  };
  walk(root);
  return out;
}

type SectionPlan = {
  id: string;
  title: string;
  file: string;
  existing: number;
  target: number;
  add: number;
  addByGrade: Record<Grade, number>;
  topics: string[];
};

type TrackPlan = {
  track: TrackId;
  existing: number;
  target: number;
  add: number;
  existingByGrade: Record<Grade, number>;
  goalByGrade: Record<Grade, number>;
  addByGrade: Record<Grade, number>;
  sections: SectionPlan[];
};

function main() {
  const questions = readQuestions();
  const plans: TrackPlan[] = [];

  for (const track of TRACKS) {
    const trackQuestions = questions.filter((question) => question.track === track.id);
    const sections = TRACK_SECTIONS[track.id];
    const existingBySection = new Map<string, number>();
    const existingByGrade: Record<Grade, number> = { junior: 0, middle: 0, senior: 0 };
    for (const question of trackQuestions) {
      existingBySection.set(question.section, (existingBySection.get(question.section) ?? 0) + 1);
      existingByGrade[question.level] += 1;
    }

    const targetTotal = targetForTrack(track.id);
    const needs = sections.map((section) => Math.max(0, existingBySection.get(section.id) ?? 0));
    const sectionTargets = [...needs];
    let remaining = targetTotal - sectionTargets.reduce((sum, value) => sum + value, 0);
    if (remaining < 0) {
      throw new Error(`${track.id}: existing ${sectionTargets.reduce((a, b) => a + b, 0)} exceeds target ${targetTotal}`);
    }
    while (remaining > 0) {
      let best = 0;
      for (let index = 1; index < sectionTargets.length; index += 1) {
        if (sectionTargets[index] < sectionTargets[best]) best = index;
      }
      sectionTargets[best] += 1;
      remaining -= 1;
    }

    const goalByGrade = gradeGoals(track.id, existingByGrade);
    const addByGrade: Record<Grade, number> = {
      junior: goalByGrade.junior - existingByGrade.junior,
      middle: goalByGrade.middle - existingByGrade.middle,
      senior: goalByGrade.senior - existingByGrade.senior,
    };
    for (const grade of GRADES) {
      if (addByGrade[grade] < 0) {
        throw new Error(`${track.id}: goal ${grade}=${goalByGrade[grade]} below existing ${existingByGrade[grade]}`);
      }
    }
    const totalAdd = addByGrade.junior + addByGrade.middle + addByGrade.senior;
    const sectionNeeds = sectionTargets.map((target, index) => target - (existingBySection.get(sections[index].id) ?? 0));
    if (sectionNeeds.reduce((sum, value) => sum + value, 0) !== totalAdd) {
      throw new Error(`${track.id}: section needs do not match grade needs`);
    }

    const breakdown = sections.map(() => ({ junior: 0, middle: 0, senior: 0 }));
    const remainingNeeds = [...sectionNeeds];
    for (const grade of GRADES) {
      let left = addByGrade[grade];
      while (left > 0) {
        let best = -1;
        for (let index = 0; index < remainingNeeds.length; index += 1) {
          if (remainingNeeds[index] <= 0) continue;
          if (best === -1 || remainingNeeds[index] > remainingNeeds[best]) best = index;
        }
        if (best === -1) throw new Error(`${track.id}: no capacity for ${grade}`);
        breakdown[best][grade] += 1;
        remainingNeeds[best] -= 1;
        left -= 1;
      }
    }

    plans.push({
      track: track.id,
      existing: trackQuestions.length,
      target: targetTotal,
      add: totalAdd,
      existingByGrade,
      goalByGrade,
      addByGrade,
      sections: sections.map((section, index) => ({
        id: section.id,
        title: section.title,
        file: `content/questions/${track.id}/${section.id}.json`,
        existing: existingBySection.get(section.id) ?? 0,
        target: sectionTargets[index],
        add: sectionNeeds[index],
        addByGrade: breakdown[index],
        topics: topicsForQuestion(track.id, section.id),
      })),
    });
  }

  const totalAdd = plans.reduce((sum, plan) => sum + plan.add, 0);
  const finalTotal = plans.reduce((sum, plan) => sum + plan.target, 0);

  const json = {
    generatedAt: "2026-12",
    totalTarget: finalTotal,
    totalAdd,
    waves: WAVES,
    tracks: Object.fromEntries(plans.map((plan) => [plan.track, plan])),
  };
  fs.writeFileSync(path.join(process.cwd(), "content", "expansion-targets.json"), `${JSON.stringify(json, null, 2)}\n`);

  const lines: string[] = [];
  lines.push("# План расширения базы до 1340 вопросов");
  lines.push("");
  lines.push(`Сгенерировано из текущего контента. Новых вопросов: **${totalAdd}**, итог: **${finalTotal}**.`);
  lines.push("");
  lines.push("Цели по грейдам (итоговые): технические треки — 20 Junior / 40 Middle / 40 Senior; English — 25/38/37; Behavioral — 8/16/16.");
  lines.push("Новые вопросы генерируются строго по таблицам ниже: файл = `content/questions/<track>/<section>.json`, массив JSON, в каждом вопросе обязательны `section` и `topics` (см. колонку «Темы»).");
  lines.push("");
  lines.push("## Сводка");
  lines.push("");
  lines.push("| Трек | Было | + Junior | + Middle | + Senior | + Всего | Станет |");
  lines.push("| --- | ---: | ---: | ---: | ---: | ---: | ---: |");
  for (const plan of plans) {
    lines.push(
      `| ${plan.track} | ${plan.existing} | ${plan.addByGrade.junior} | ${plan.addByGrade.middle} | ${plan.addByGrade.senior} | ${plan.add} | ${plan.target} |`,
    );
  }
  lines.push(`| **Итого** | **${plans.reduce((s, p) => s + p.existing, 0)}** | **${plans.reduce((s, p) => s + p.addByGrade.junior, 0)}** | **${plans.reduce((s, p) => s + p.addByGrade.middle, 0)}** | **${plans.reduce((s, p) => s + p.addByGrade.senior, 0)}** | **${totalAdd}** | **${finalTotal}** |`);
  lines.push("");

  for (const wave of WAVES) {
    lines.push(`## Волна ${wave.wave}. ${wave.title}`);
    lines.push("");
    for (const trackId of wave.tracks) {
      const plan = plans.find((item) => item.track === trackId)!;
      lines.push(`### ${trackId}: +${plan.add} → ${plan.target}`);
      lines.push("");
      lines.push("| Файл | Подтема | +J | +M | +S | +Всего | Цель секции | Темы (`topics`) |");
      lines.push("| --- | --- | ---: | ---: | ---: | ---: | ---: | --- |");
      for (const section of plan.sections) {
        if (section.add === 0) {
          lines.push(
            `| \`${section.file}\` | ${section.title} | 0 | 0 | 0 | 0 | ${section.target} (уже ${section.existing}) | ${section.topics.join(", ")} |`,
          );
        } else {
          lines.push(
            `| \`${section.file}\` | ${section.title} | ${section.addByGrade.junior} | ${section.addByGrade.middle} | ${section.addByGrade.senior} | ${section.add} | ${section.target} (уже ${section.existing}) | ${section.topics.join(", ")} |`,
          );
        }
      }
      lines.push("");
    }
  }

  lines.push("## Требования к новым вопросам");
  lines.push("");
  lines.push("- Точно соблюдать количество по файлу и разбивку J/M/S; `level` = `junior` | `middle` | `senior`.");
  lines.push("- `id` — уникальный kebab-case с префиксом трека (`js-`, `ts-`, `web-`, `react-`, `next-`, `css-`, `node-`, `api-`, `db-`, `arch-`, `sd-`, `qa-`, `beh-`, `en-`).");
  lines.push("- `section` — id подтемы из таблицы; `topics` — ровно указанные в таблице кураторские темы (можно добавить ещё одну уместную тему, если вопрос действительно ей соответствует).");
  lines.push("- `type`: `theory`, `output` (обязательны `code`, `options`, `correctOption`), `quiz` (обязательны `options`, `correctOption`), `design` (для system-design, с `rubric`), `behavioral`, `english` (обязательны `options`, `correctOption`).");
  lines.push("- В каждом вопросе: `question`, `shortAnswer` (1–3 предложения), `answer` (Markdown, 600–1600 знаков: суть → механика/пример → trade-offs/ошибки), `pitfalls` (1–3), `followUps` (1–3), `tags` (2–5), `sources` (1–2 официальных/авторитетных URL), `verifiedAt: \"2026-12\"`, `mustKnow` (true у ~40–50% средних/сложных, у junior реже).");
  lines.push("- Junior-вопросы — действительно базовые: определения, простые примеры, «что выведет код» на 3–5 строк, первое понимание механизма. Middle — уверенное применение и типичные ловушки. Senior — внутренности, trade-offs, архитектурные последствия, нетипичные случаи.");
  lines.push("- Не дублировать существующие вопросы трека; проверять по ID/темам. Для CI/CD (engineering) глубина: пайплайны, кеш, матрицы, артефакты, окружения, секреты, OIDC, Docker multi-stage, canary/blue-green, feature flags, rollback, миграции без простоя, Git-стратегии, code review, supply chain.");
  lines.push("- После генерации: `npm run content:validate` должен проходить; количество вопросов в треке обновляется в `src/lib/tracks.ts` только при завершении трека (в PR волны).");
  lines.push("");

  fs.writeFileSync(path.join(process.cwd(), "docs", "expansion-plan.md"), `${lines.join("\n")}\n`);
  console.log(`Plan written: ${totalAdd} new questions, ${finalTotal} total.`);
  for (const plan of plans) {
    console.log(
      `${plan.track.padEnd(14)} +${String(plan.add).padStart(3)} → ${plan.target}  (J+${plan.addByGrade.junior}, M+${plan.addByGrade.middle}, S+${plan.addByGrade.senior})`,
    );
  }
}

main();
