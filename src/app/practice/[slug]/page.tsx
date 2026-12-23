import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TaskHeader } from "@/components/task-header";
import { TaskWorkspace } from "@/components/task-workspace";
import { getAllTasks, getTaskBySlug } from "@/lib/content.server";

type TaskPageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllTasks().map((task) => ({ slug: task.slug }));
}

export async function generateMetadata({ params }: TaskPageProps): Promise<Metadata> {
  const { slug } = await params;
  const task = getTaskBySlug(slug);
  if (!task) return { title: "Задача не найдена" };
  return { title: `${task.title} — практика`, description: task.summary };
}

export default async function TaskPage({ params }: TaskPageProps) {
  const { slug } = await params;
  const task = getTaskBySlug(slug);
  if (!task) notFound();

  return (
    <div className="mx-auto max-w-[1280px]">
      <TaskHeader task={task} />
      <TaskWorkspace task={task} />
    </div>
  );
}
