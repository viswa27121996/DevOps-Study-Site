import { Icon } from "@/components/ui/Icon";
import { DailyRevisionClient } from "@/components/daily-revision/DailyRevisionClient";
import { getAllSelfCheckQuestions, getCategories } from "@/lib/content-registry";

export default function DailyRevisionPage() {
  const questions = getAllSelfCheckQuestions();
  const categories = getCategories();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 lg:px-8">
      <div className="mb-8 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-muted text-accent-strong">
          <Icon name="CalendarCheck" size={22} />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg">Daily Revision</h1>
          <p className="text-sm text-fg-muted">
            A fresh random set of self-check questions from {questions.length} across every
            chapter. Answers are saved locally as you go.
          </p>
        </div>
      </div>

      {questions.length === 0 ? (
        <p className="text-sm text-fg-subtle">No questions yet.</p>
      ) : (
        <DailyRevisionClient questions={questions} categories={categories} />
      )}
    </div>
  );
}
