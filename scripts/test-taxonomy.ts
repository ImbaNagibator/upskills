import assert from "node:assert/strict";
import {
  ALL_GRADES,
  GRADE_PRESETS,
  gradesToParam,
  normalizeGrades,
  parseGradesParam,
  toggleGrade,
} from "../src/lib/grades";
import {
  CURATED_TOPICS,
  TRACK_SECTIONS,
  isValidTopic,
  topicsForQuestion,
} from "../src/lib/taxonomy";
import { TRACKS } from "../src/lib/tracks";

// ——— Грейды ————————————————————————————————————————————————
assert.deepEqual(ALL_GRADES, ["junior", "middle", "senior"]);
assert.deepEqual(parseGradesParam(null), ALL_GRADES);
assert.deepEqual(parseGradesParam(""), ALL_GRADES);
assert.deepEqual(parseGradesParam("senior,junior"), ["junior", "senior"]);
assert.deepEqual(parseGradesParam("junior,junior"), ["junior"]);
assert.deepEqual(parseGradesParam("unknown"), ALL_GRADES);
assert.equal(gradesToParam(["senior", "junior"]), "junior,senior");

assert.deepEqual(toggleGrade(["junior", "middle", "senior"], "middle"), ["junior", "senior"]);
assert.deepEqual(toggleGrade(["junior"], "senior"), ["junior", "senior"]);
assert.deepEqual(toggleGrade(["junior"], "junior"), ["junior"]); // последний снять нельзя
assert.deepEqual(normalizeGrades(["senior", "bad", "junior"]), ["junior", "senior"]);

// Пресеты покрывают основные сценарии и состоят из валидных грейдов.
assert.equal(GRADE_PRESETS.length, 6);
for (const preset of GRADE_PRESETS) {
  assert.ok(preset.grades.length >= 1);
  assert.deepEqual(normalizeGrades(preset.grades), preset.grades);
}
assert.deepEqual(GRADE_PRESETS.find((preset) => preset.id === "junior")?.grades, ["junior"]);
assert.deepEqual(GRADE_PRESETS.find((preset) => preset.id === "junior-middle")?.grades, ["junior", "middle"]);
assert.deepEqual(GRADE_PRESETS.find((preset) => preset.id === "middle-senior")?.grades, ["middle", "senior"]);

// ——— Таксономия ————————————————————————————————————————————
assert.ok(CURATED_TOPICS.length >= 15);
const topicIds = new Set<string>();
for (const topic of CURATED_TOPICS) {
  assert.match(topic.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.ok(!topicIds.has(topic.id), `duplicate topic ${topic.id}`);
  topicIds.add(topic.id);
  assert.ok(isValidTopic(topic.id));
  assert.ok(topic.title.length > 3 && topic.description.length > 20);
}
assert.equal(isValidTopic("not-a-topic"), false);
// CI/CD — отдельная сквозная тема.
assert.ok(isValidTopic("ci-cd-release"));

const sectionIds = new Set<string>();
for (const track of TRACKS) {
  const sections = TRACK_SECTIONS[track.id];
  assert.ok(sections.length >= 4, `${track.id}: too few sections`);
  for (const section of sections) {
    assert.match(section.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(!sectionIds.has(section.id), `duplicate section ${section.id}`);
    sectionIds.add(section.id);
    assert.ok(section.title.length > 3 && section.description.length > 10);
    const topics = topicsForQuestion(track.id, section.id);
    assert.ok(topics.length > 0, `no topics for ${track.id}/${section.id}`);
    for (const topicId of topics) {
      assert.ok(topicIds.has(topicId), `unknown topic ${topicId} for ${track.id}/${section.id}`);
    }
  }
}

// Секция CI-пайплайнов и CD/релизов существует и привязана к теме ci-cd-release.
for (const sectionId of ["qa-ci-pipelines", "qa-cd-release"]) {
  assert.ok(TRACK_SECTIONS.engineering.some((section) => section.id === sectionId));
  assert.ok(topicsForQuestion("engineering", sectionId).includes("ci-cd-release"));
}

console.log(
  `Grades & taxonomy: OK (${GRADE_PRESETS.length} presets, ${CURATED_TOPICS.length} topics, ${sectionIds.size} sections)`,
);
