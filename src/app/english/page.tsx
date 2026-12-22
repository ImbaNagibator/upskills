import { EnglishHub } from "@/components/english-hub";
import { getAllQuestionMetas, getPhrases, getVocabulary } from "@/lib/content.server";

export const metadata = {
  title: "English for IT",
  description:
    "Английский для технических собеседований и работы: IT-лексика, фразы для интервью, дейликов и code review, грамматика.",
};

export default function EnglishPage() {
  const vocabulary = getVocabulary();
  const phrases = getPhrases();
  const grammarQuestions = getAllQuestionMetas().filter((question) => question.track === "english");
  const sampleWords = vocabulary.slice(0, 8).map((word) => ({
    term: word.term,
    translation: word.translation,
    partOfSpeech: word.partOfSpeech,
    level: word.level,
  }));

  return (
    <EnglishHub
      grammarQuestions={grammarQuestions}
      vocabCount={vocabulary.length}
      phraseCount={phrases.length}
      sampleWords={sampleWords}
    />
  );
}
