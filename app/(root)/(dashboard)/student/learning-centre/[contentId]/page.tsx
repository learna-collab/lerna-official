"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  Clock3,
  FileText,
  Lightbulb,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";

import { StudentService } from "@/app/services/student.service";

type LearningStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";

interface LearningSection {
  heading: string;
  explanation: string;
  key_points: string[];
}

interface SolvedExample {
  question: string;
  steps: string[];
  answer: string;
  explanation: string;
}

interface PracticeQuestion {
  question_id: string;
  question: string;
  question_type: "multiple_choice" | "short_answer" | "true_false";
  options: string[];
  hint: string | null;
  marks: number;
}

interface LearningActivity {
  title: string;
  activity_type: string;
  instructions: string;
  expected_outcome: string;
}

interface GlossaryItem {
  term: string;
  meaning: string;
}

interface LearningDocument {
  title: string;
  introduction: string;
  learning_objectives: string[];
  sections: LearningSection[];
  solved_examples: SolvedExample[];
  practice_questions: PracticeQuestion[];
  activities: LearningActivity[];
  glossary: GlossaryItem[];
  summary: string;
  source_coverage: "COMPLETE" | "PARTIAL" | "INSUFFICIENT";
  generation_warnings: string[];
}

interface ActivityProgress {
  completed_sections: string[];
  completed_activities: string[];
  question_attempts: Record<string, unknown>;
}

interface LessonProgress {
  status: LearningStatus;
  score: number | null;
  attempts_count: number;
  activity_progress?: ActivityProgress;
}

interface LessonContentResponse {
  id: string;
  lesson_id: string;
  version: number;
  status: string;
  lesson: {
    title: string;
    topic: string | null;
    week_number: number;
    file_url: string | null;
  };
  content: LearningDocument;
  progress: LessonProgress;
}

interface AnswerFeedback {
  question_id: string;
  is_correct: boolean;
  submitted_answer: string;
  correct_answer: string;
  explanation: string;
  hint: string | null;
  attempts: number;
  score: number;
  progress_status: LearningStatus;
}

function getErrorMessage(error: unknown) {
  const err = error as {
    response?: { data?: { detail?: string; message?: string } };
  };

  return (
    err.response?.data?.detail ||
    err.response?.data?.message ||
    "Something went wrong. Please try again."
  );
}

function getCoverageLabel(coverage: LearningDocument["source_coverage"]) {
  if (coverage === "COMPLETE") return "Source coverage complete";
  if (coverage === "PARTIAL") return "Partial source coverage";
  return "Limited source coverage";
}

export default function StudentLearningLessonPage() {
  const params = useParams<{ contentId: string }>();
  const router = useRouter();

  const contentId = params.contentId;

  const [lesson, setLesson] = useState<LessonContentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingProgress, setSavingProgress] = useState(false);

  const [completedSections, setCompletedSections] = useState<string[]>([]);
  const [completedActivities, setCompletedActivities] = useState<string[]>([]);

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, AnswerFeedback>>({});
  const [submittingQuestion, setSubmittingQuestion] = useState<string | null>(
    null,
  );

  const [expandedExamples, setExpandedExamples] = useState<number[]>([]);
  const [showGlossary, setShowGlossary] = useState(false);

  const loadLesson = useCallback(async () => {
    if (!contentId) return;

    setLoading(true);
    setError("");

    try {
      const response = (await StudentService.getLearningContent(
        contentId,
      )) as LessonContentResponse;

      setLesson(response);

      const progress = response.progress?.activity_progress;

      setCompletedSections(progress?.completed_sections ?? []);
      setCompletedActivities(progress?.completed_activities ?? []);

      const savedAttempts = progress?.question_attempts ?? {};
      const savedFeedback: Record<string, AnswerFeedback> = {};

      Object.entries(savedAttempts).forEach(([questionId, value]) => {
        const attempt = value as Partial<AnswerFeedback>;

        if (
          typeof attempt.is_correct === "boolean" &&
          typeof attempt.submitted_answer === "string" &&
          typeof attempt.correct_answer === "string" &&
          typeof attempt.explanation === "string"
        ) {
          savedFeedback[questionId] = attempt as AnswerFeedback;
        }
      });

      setFeedback(savedFeedback);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [contentId]);

  useEffect(() => {
    void Promise.resolve().then(() => loadLesson());
  }, [loadLesson]);

  const document = lesson?.content;

  const allSectionsCompleted = useMemo(() => {
    if (!document?.sections.length) return true;

    return document.sections.every((section) =>
      completedSections.includes(section.heading),
    );
  }, [document, completedSections]);

  const allActivitiesCompleted = useMemo(() => {
    if (!document?.activities.length) return true;

    return document.activities.every((activity) =>
      completedActivities.includes(activity.title),
    );
  }, [document, completedActivities]);

  const allQuestionsAnswered = useMemo(() => {
    if (!document?.practice_questions.length) return true;

    return document.practice_questions.every((question) =>
      Boolean(feedback[question.question_id]),
    );
  }, [document, feedback]);

  const saveProgress = async (
    nextSections: string[],
    nextActivities: string[],
  ) => {
    setSavingProgress(true);

    try {
      await StudentService.updateLearningProgress(contentId, {
        completed_sections: nextSections,
        completed_activities: nextActivities,
      });

      setCompletedSections(nextSections);
      setCompletedActivities(nextActivities);

      // Refresh authoritative progress after saving.
      const updated = (await StudentService.getLessonProgress(
        contentId,
      )) as LessonProgress;

      setLesson((current) =>
        current
          ? {
              ...current,
              progress: {
                ...current.progress,
                ...updated,
              },
            }
          : current,
      );
    } catch (err) {
      window.alert(getErrorMessage(err));
    } finally {
      setSavingProgress(false);
    }
  };

  const toggleSection = async (heading: string) => {
    const next = completedSections.includes(heading)
      ? completedSections.filter((item) => item !== heading)
      : [...completedSections, heading];

    await saveProgress(next, completedActivities);
  };

  const toggleActivity = async (title: string) => {
    const next = completedActivities.includes(title)
      ? completedActivities.filter((item) => item !== title)
      : [...completedActivities, title];

    await saveProgress(completedSections, next);
  };

  const submitAnswer = async (question: PracticeQuestion) => {
    const answer = answers[question.question_id]?.trim();

    if (!answer) {
      window.alert("Please provide an answer before submitting.");
      return;
    }

    setSubmittingQuestion(question.question_id);

    try {
      const result = (await StudentService.submitPracticeAnswer(
        contentId,
        question.question_id,
        answer,
      )) as AnswerFeedback;

      setFeedback((current) => ({
        ...current,
        [question.question_id]: result,
      }));

      const updatedProgress = (await StudentService.getLessonProgress(
        contentId,
      )) as LessonProgress;

      setLesson((current) =>
        current
          ? {
              ...current,
              progress: {
                ...current.progress,
                ...updatedProgress,
              },
            }
          : current,
      );
    } catch (err) {
      window.alert(getErrorMessage(err));
    } finally {
      setSubmittingQuestion(null);
    }
  };

  const toggleExample = (index: number) => {
    setExpandedExamples((current) =>
      current.includes(index)
        ? current.filter((item) => item !== index)
        : [...current, index],
    );
  };

  const completedCount =
    completedSections.length +
    completedActivities.length +
    Object.keys(feedback).length;

  const totalCount =
    (document?.sections.length ?? 0) +
    (document?.activities.length ?? 0) +
    (document?.practice_questions.length ?? 0);

  const completionPercentage = totalCount
    ? Math.round((completedCount / totalCount) * 100)
    : 0;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto animate-spin text-[#3b71e8]" size={32} />
          <p className="mt-3 text-sm text-slate-500">Loading your lesson...</p>
        </div>
      </div>
    );
  }

  if (error || !lesson || !document) {
    return (
      <div className="mx-auto max-w-xl p-6 pt-12 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
          <CircleHelp className="text-red-600" size={26} />
        </div>

        <h1 className="mt-4 text-xl font-bold text-[#1f1f1f]">
          Unable to open this lesson
        </h1>

        <p className="mt-2 text-sm leading-6 text-slate-500">
          {error || "This lesson may no longer be available to your class."}
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => void loadLesson()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#3b71e8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2d5fc9]"
          >
            <RefreshCw size={16} />
            Try again
          </button>

          <Link
            href="/student/learning-centre"
            className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to lessons
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-7 p-4 sm:p-6 lg:p-8">
      {/* Back and heading */}
      <div>
        <Link
          href="/student/learning-centre"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-[#3b71e8]"
        >
          <ArrowLeft size={17} />
          Back to Learning Centre
        </Link>

        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#3b71e8]">
                Week {lesson.lesson.week_number}
              </span>

              <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">
                Version {lesson.version}
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-[#1f1f1f] sm:text-3xl">
              {document.title || lesson.lesson.title}
            </h1>

            {lesson.lesson.topic && (
              <p className="mt-2 font-medium text-[#3b71e8]">
                {lesson.lesson.topic}
              </p>
            )}
          </div>

          {lesson.lesson.file_url && (
            <a
              href={lesson.lesson.file_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FileText size={17} />
              Original lesson note
            </a>
          )}
        </div>
      </div>

      {/* Progress */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold text-[#1f1f1f]">
              Your learning progress
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Complete the lesson sections, activities and practice questions.
            </p>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-2xl font-bold text-[#3b71e8]">
              {completionPercentage}%
            </p>
            <p className="text-xs text-slate-500">
              {completedCount} of {totalCount} completed
            </p>
          </div>
        </div>

        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-[#3b71e8] transition-all"
            style={{ width: `${completionPercentage}%` }}
          />
        </div>

        {savingProgress && (
          <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">
            <Loader2 size={13} className="animate-spin" />
            Saving your progress...
          </p>
        )}
      </section>

      {/* Introduction */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-center gap-2">
          <Sparkles className="text-[#f28c28]" size={20} />
          <h2 className="text-lg font-bold text-[#1f1f1f]">Introduction</h2>
        </div>

        <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600 sm:text-base">
          {document.introduction}
        </p>

        {document.learning_objectives.length > 0 && (
          <div className="mt-6 rounded-lg bg-blue-50 p-4">
            <h3 className="font-semibold text-[#1f1f1f]">
              What you will learn
            </h3>

            <ul className="mt-3 space-y-2">
              {document.learning_objectives.map((objective, index) => (
                <li
                  key={`${index}-${objective}`}
                  className="flex items-start gap-2 text-sm leading-6 text-slate-700"
                >
                  <CheckCircle2
                    size={16}
                    className="mt-1 shrink-0 text-[#3b71e8]"
                  />
                  {objective}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Lesson sections */}
      {document.sections.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="text-[#3b71e8]" size={21} />
            <h2 className="text-xl font-bold text-[#1f1f1f]">
              Lesson explanations
            </h2>
          </div>

          {document.sections.map((section, index) => {
            const isCompleted = completedSections.includes(section.heading);

            return (
              <article
                key={`${index}-${section.heading}`}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#3b71e8]">
                      Section {index + 1}
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-[#1f1f1f]">
                      {section.heading}
                    </h3>
                  </div>

                  {isCompleted && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-700">
                      <CheckCircle2 size={15} />
                      Completed
                    </span>
                  )}
                </div>

                <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600">
                  {section.explanation}
                </p>

                {section.key_points.length > 0 && (
                  <div className="mt-5 rounded-lg bg-slate-50 p-4">
                    <h4 className="text-sm font-semibold text-[#1f1f1f]">
                      Key points to remember
                    </h4>

                    <ul className="mt-3 space-y-2">
                      {section.key_points.map((point, pointIndex) => (
                        <li
                          key={`${pointIndex}-${point}`}
                          className="flex items-start gap-2 text-sm leading-6 text-slate-600"
                        >
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#f28c28]" />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <button
                  type="button"
                  disabled={savingProgress}
                  onClick={() => void toggleSection(section.heading)}
                  className={`mt-5 inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${
                    isCompleted
                      ? "border border-green-200 bg-green-50 text-green-700 hover:bg-green-100"
                      : "bg-[#3b71e8] text-white hover:bg-[#2d5fc9]"
                  }`}
                >
                  <CheckCircle2 size={16} />
                  {isCompleted ? "Mark as not completed" : "Mark as completed"}
                </button>
              </article>
            );
          })}
        </section>
      )}

      {/* Solved examples */}
      {document.solved_examples.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-[#1f1f1f]">
              Solved examples
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Study these examples to understand how to approach similar
              questions.
            </p>
          </div>

          {document.solved_examples.map((example, index) => {
            const expanded = expandedExamples.includes(index);

            return (
              <article
                key={index}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => toggleExample(index)}
                  className="flex w-full items-center justify-between gap-3 p-5 text-left"
                >
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#3b71e8]">
                      Example {index + 1}
                    </p>
                    <p className="mt-2 font-semibold leading-6 text-[#1f1f1f]">
                      {example.question}
                    </p>
                  </div>

                  {expanded ? (
                    <ChevronUp className="shrink-0 text-slate-400" />
                  ) : (
                    <ChevronDown className="shrink-0 text-slate-400" />
                  )}
                </button>

                {expanded && (
                  <div className="border-t border-slate-100 p-5">
                    <h4 className="text-sm font-semibold text-[#1f1f1f]">
                      Step-by-step solution
                    </h4>

                    <ol className="mt-3 space-y-3">
                      {example.steps.map((step, stepIndex) => (
                        <li
                          key={stepIndex}
                          className="flex items-start gap-3 text-sm leading-6 text-slate-600"
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-[#3b71e8]">
                            {stepIndex + 1}
                          </span>
                          {step}
                        </li>
                      ))}
                    </ol>

                    <div className="mt-5 rounded-lg border border-green-200 bg-green-50 p-4">
                      <p className="text-xs font-bold uppercase tracking-wide text-green-700">
                        Answer
                      </p>
                      <p className="mt-2 whitespace-pre-line text-sm font-semibold leading-6 text-green-900">
                        {example.answer}
                      </p>
                    </div>

                    {example.explanation && (
                      <p className="mt-4 text-sm leading-6 text-slate-600">
                        {example.explanation}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* Practice questions */}
      {document.practice_questions.length > 0 && (
        <section className="space-y-4">
          <div>
            <div className="flex items-center gap-2">
              <CircleHelp className="text-[#3b71e8]" size={21} />
              <h2 className="text-xl font-bold text-[#1f1f1f]">
                Practice questions
              </h2>
            </div>

            <p className="mt-1 text-sm text-slate-500">
              Try each question. Your answer will be checked immediately.
            </p>
          </div>

          {document.practice_questions.map((question, index) => {
            const result = feedback[question.question_id];
            const isSubmitting = submittingQuestion === question.question_id;

            const options =
              question.question_type === "true_false" &&
              question.options.length === 0
                ? ["True", "False"]
                : question.options;

            return (
              <article
                key={question.question_id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-[#3b71e8]">
                    Question {index + 1}
                  </span>

                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                    {question.marks} {question.marks === 1 ? "mark" : "marks"}
                  </span>
                </div>

                <h3 className="mt-3 font-semibold leading-7 text-[#1f1f1f]">
                  {question.question}
                </h3>

                {question.question_type === "multiple_choice" ||
                question.question_type === "true_false" ? (
                  <div className="mt-4 space-y-2">
                    {options.map((option, optionIndex) => {
                      const selected = answers[question.question_id] === option;

                      return (
                        <button
                          key={`${optionIndex}-${option}`}
                          type="button"
                          disabled={Boolean(result) || isSubmitting}
                          onClick={() =>
                            setAnswers((current) => ({
                              ...current,
                              [question.question_id]: option,
                            }))
                          }
                          className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left text-sm transition disabled:cursor-not-allowed ${
                            selected
                              ? "border-[#3b71e8] bg-blue-50 text-[#1f1f1f]"
                              : "border-slate-200 text-slate-600 hover:border-[#3b71e8]/50 hover:bg-slate-50"
                          }`}
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              selected
                                ? "border-[#3b71e8] bg-[#3b71e8]"
                                : "border-slate-300"
                            }`}
                          >
                            {selected && (
                              <span className="h-2 w-2 rounded-full bg-white" />
                            )}
                          </span>
                          {option}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-4">
                    <label
                      htmlFor={`answer-${question.question_id}`}
                      className="mb-2 block text-sm font-medium text-slate-600"
                    >
                      Your answer
                    </label>

                    <textarea
                      id={`answer-${question.question_id}`}
                      rows={3}
                      disabled={Boolean(result) || isSubmitting}
                      value={answers[question.question_id] ?? ""}
                      onChange={(event) =>
                        setAnswers((current) => ({
                          ...current,
                          [question.question_id]: event.target.value,
                        }))
                      }
                      placeholder="Type your answer here..."
                      className="w-full rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-[#3b71e8] focus:ring-2 focus:ring-[#3b71e8]/10 disabled:bg-slate-50"
                    />
                  </div>
                )}

                {question.hint && !result && (
                  <div className="mt-4 rounded-lg bg-orange-50 p-3">
                    <p className="flex items-center gap-2 text-xs font-semibold text-orange-800">
                      <Lightbulb size={15} />
                      Hint
                    </p>
                    <p className="mt-1 text-sm leading-6 text-orange-800">
                      {question.hint}
                    </p>
                  </div>
                )}

                {!result && (
                  <button
                    type="button"
                    disabled={
                      isSubmitting || !answers[question.question_id]?.trim()
                    }
                    onClick={() => void submitAnswer(question)}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#3b71e8] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2d5fc9] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Checking...
                      </>
                    ) : (
                      <>
                        <Send size={15} />
                        Submit answer
                      </>
                    )}
                  </button>
                )}

                {result && (
                  <div
                    className={`mt-5 rounded-lg border p-4 ${
                      result.is_correct
                        ? "border-green-200 bg-green-50"
                        : "border-red-200 bg-red-50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {result.is_correct ? (
                        <CheckCircle2 className="text-green-700" size={19} />
                      ) : (
                        <XCircle className="text-red-700" size={19} />
                      )}

                      <p
                        className={`font-bold ${
                          result.is_correct ? "text-green-800" : "text-red-800"
                        }`}
                      >
                        {result.is_correct ? "Correct answer!" : "Not quite"}
                      </p>
                    </div>

                    {!result.is_correct && (
                      <p className="mt-3 text-sm leading-6 text-slate-700">
                        <strong>Correct answer:</strong> {result.correct_answer}
                      </p>
                    )}

                    <p className="mt-3 text-sm leading-6 text-slate-700">
                      <strong>Explanation:</strong> {result.explanation}
                    </p>

                    <p className="mt-3 text-xs font-medium text-slate-500">
                      Your practice score: {result.score}%
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* Activities */}
      {document.activities.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-[#1f1f1f]">
              Learning activities
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Complete these activities to reinforce what you have learned.
            </p>
          </div>

          {document.activities.map((activity, index) => {
            const completed = completedActivities.includes(activity.title);

            return (
              <article
                key={`${index}-${activity.title}`}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#3b71e8]">
                      Activity {index + 1} ·{" "}
                      {activity.activity_type.replaceAll("_", " ")}
                    </p>
                    <h3 className="mt-1 font-bold text-[#1f1f1f]">
                      {activity.title}
                    </h3>
                  </div>

                  {completed && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-700">
                      <CheckCircle2 size={15} />
                      Completed
                    </span>
                  )}
                </div>

                <p className="mt-3 whitespace-pre-line text-sm leading-6 text-slate-600">
                  {activity.instructions}
                </p>

                <div className="mt-4 rounded-lg bg-slate-50 p-3">
                  <p className="text-xs font-semibold text-slate-500">
                    EXPECTED OUTCOME
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-700">
                    {activity.expected_outcome}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={savingProgress}
                  onClick={() => void toggleActivity(activity.title)}
                  className={`mt-4 inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-50 ${
                    completed
                      ? "border border-green-200 bg-green-50 text-green-700"
                      : "bg-[#3b71e8] text-white hover:bg-[#2d5fc9]"
                  }`}
                >
                  <CheckCircle2 size={16} />
                  {completed
                    ? "Mark as not completed"
                    : "Mark activity complete"}
                </button>
              </article>
            );
          })}
        </section>
      )}

      {/* Glossary */}
      {document.glossary.length > 0 && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <button
            type="button"
            onClick={() => setShowGlossary((current) => !current)}
            className="flex w-full items-center justify-between p-5 text-left"
          >
            <div>
              <h2 className="font-bold text-[#1f1f1f]">
                Key words and glossary
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Review important terms from this lesson.
              </p>
            </div>

            {showGlossary ? (
              <ChevronUp className="text-slate-400" />
            ) : (
              <ChevronDown className="text-slate-400" />
            )}
          </button>

          {showGlossary && (
            <div className="space-y-3 border-t border-slate-100 p-5">
              {document.glossary.map((item, index) => (
                <div key={`${index}-${item.term}`}>
                  <p className="font-semibold text-[#3b71e8]">{item.term}</p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">
                    {item.meaning}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Summary */}
      <section className="rounded-xl border border-blue-100 bg-blue-50 p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Trophy className="text-[#3b71e8]" size={21} />
          <h2 className="text-lg font-bold text-[#1f1f1f]">Lesson summary</h2>
        </div>

        <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-700">
          {document.summary}
        </p>
      </section>

      {/* Original lesson source and warnings */}
      {(document.generation_warnings.length > 0 ||
        document.source_coverage !== "COMPLETE") && (
        <section className="rounded-xl border border-orange-200 bg-orange-50 p-5">
          <p className="text-sm font-semibold text-orange-900">
            Learning material note
          </p>

          <p className="mt-2 text-sm text-orange-800">
            {getCoverageLabel(document.source_coverage)}
          </p>

          {document.generation_warnings.length > 0 && (
            <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-orange-800">
              {document.generation_warnings.map((warning, index) => (
                <li key={index}>{warning}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Footer */}
      <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 text-slate-500">
          Your Learning Centre activity is private and does not change your
          official examination results.
        </p>

        <Link
          href="/student/learning-centre"
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft size={16} />
          Back to lessons
        </Link>
      </div>
    </div>
  );
}
