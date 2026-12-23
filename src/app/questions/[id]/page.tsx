import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuestionView } from "@/components/question-view";
import { getAllQuestions, getQuestionById } from "@/lib/content.server";

type QuestionPageProps = {
  params: Promise<{ id: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllQuestions().map((question) => ({ id: question.id }));
}

export async function generateMetadata({ params }: QuestionPageProps): Promise<Metadata> {
  const { id } = await params;
  const question = getQuestionById(id);
  if (!question) return { title: "Вопрос не найден" };
  return {
    title: question.question,
    description: question.shortAnswer.slice(0, 180),
  };
}

export default async function QuestionPage({ params }: QuestionPageProps) {
  const { id } = await params;
  const question = getQuestionById(id);
  if (!question) notFound();

  const trackQuestions = getAllQuestions().filter((item) => item.track === question.track);
  const indexInTrack = trackQuestions.findIndex((item) => item.id === question.id);
  const previous = indexInTrack > 0 ? trackQuestions[indexInTrack - 1] : undefined;
  const next = indexInTrack < trackQuestions.length - 1 ? trackQuestions[indexInTrack + 1] : undefined;
  const related = getAllQuestions()
    .filter(
      (item) =>
        item.id !== question.id &&
        (item.track === question.track || item.tags.some((tag) => question.tags.includes(tag))),
    )
    .map((item) => ({
      item,
      overlap: item.tags.filter((tag) => question.tags.includes(tag)).length + (item.track === question.track ? 1 : 0),
    }))
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, 3)
    .map(({ item }) => item);

  return (
    <QuestionView
      question={question}
      previous={previous}
      next={next}
      related={related}
      trackCount={trackQuestions.length}
    />
  );
}
