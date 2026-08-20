import { Icon } from "@/components/ui/Icon";
import { InterviewModeClient } from "@/components/interview-mode/InterviewModeClient";
import { getAllInterviewQuestions, getCategories } from "@/lib/content-registry";

export default function InterviewModePage() {
  const questions = getAllInterviewQuestions();
  const categories = getCategories();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 lg:px-8">
      <div className="mb-8 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-muted text-accent-strong">
          <Icon name="Target" size={22} />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-fg">Interview Mode</h1>
          <p className="text-sm text-fg-muted">
            {questions.length} questions across every chapter. One at a time — think first, then
            reveal.
          </p>
        </div>
      </div>

      {questions.length === 0 ? (
        <p className="text-sm text-fg-subtle">No questions yet — they appear here as chapters are written.</p>
      ) : (
        <InterviewModeClient questions={questions} categories={categories} />
      )}
    </div>
  );
}
