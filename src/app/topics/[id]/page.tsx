import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TopicDetail } from "@/components/topic-detail";
import { getTopicWithQuestions, getTopicsWithData } from "@/lib/content.server";

type TopicPageProps = {
  params: Promise<{ id: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return getTopicsWithData().map((topic) => ({ id: topic.id }));
}

export async function generateMetadata({ params }: TopicPageProps): Promise<Metadata> {
  const { id } = await params;
  const data = getTopicWithQuestions(id);
  if (!data) return { title: "Тема не найдена" };
  return { title: `${data.topic.title} — тема`, description: data.topic.description };
}

export default async function TopicPage({ params }: TopicPageProps) {
  const { id } = await params;
  const data = getTopicWithQuestions(id);
  if (!data) notFound();
  const { topic, questions } = data;
  return (
    <TopicDetail
      topic={{
        id: topic.id,
        title: topic.title,
        description: topic.description,
        gradeCounts: topic.gradeCounts,
        trackIds: topic.trackIds,
      }}
      questions={questions}
    />
  );
}
