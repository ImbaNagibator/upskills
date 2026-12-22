import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/bits";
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
      <nav className="mb-4 flex items-center gap-2 text-xs text-muted" aria-label="Хлебные крошки">
        <Link href="/practice/" className="inline-flex items-center gap-1 transition-colors hover:text-fg">
          <ArrowLeft size={13} /> Практика
        </Link>
        <span className="text-faint">/</span>
        <span>{task.topics[0]}</span>
      </nav>
      <PageHeader kicker="Практическая задача" title={task.title} description={task.summary} />
      <TaskWorkspace task={task} />
    </div>
  );
}
