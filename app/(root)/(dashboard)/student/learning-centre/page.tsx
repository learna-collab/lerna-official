"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

import {
  BookOpen,
  CheckCircle2,
  Clock3,
  FileQuestion,
  GraduationCap,
  RefreshCw,
  Sparkles,
  AlertCircle,
  ChevronRight,
} from "lucide-react";

import { StudentService } from "@/app/services/student.service";

type LearningStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";

interface LearningLesson {
  content_id: string;
  lesson_id: string;
  title: string;
  topic: string | null;
  week_number: number;
  introduction: string;
  source_coverage: "COMPLETE" | "PARTIAL" | "INSUFFICIENT";
  sections_count: number;
  examples_count: number;
  questions_count: number;
  activities_count: number;
  progress: {
    status: LearningStatus;
    score: number | null;
    attempts_count: number;
  };
}

interface LearningCentreResponse {
  class_name: string;
  session_id: string;
  term_id: string;
  custom_class: boolean;
  lessons: LearningLesson[];
  message?: string;
}

function getErrorMessage(error: unknown) {
  const err = error as {
    response?: {
      data?: {
        detail?: string;
        message?: string;
      };
    };
  };

  return (
    err.response?.data?.detail ||
    err.response?.data?.message ||
    "Unable to load your lessons. Please try again."
  );
}

function statusLabel(status: LearningStatus) {
  switch (status) {
    case "COMPLETED":
      return "Completed";
    case "IN_PROGRESS":
      return "In progress";
    default:
      return "Not started";
  }
}

function statusStyle(status: LearningStatus) {
  switch (status) {
    case "COMPLETED":
      return "bg-green-50 text-green-700 border-green-200";
    case "IN_PROGRESS":
      return "bg-blue-50 text-blue-700 border-blue-200";
    default:
      return "bg-slate-50 text-slate-600 border-slate-200";
  }
}

export default function StudentLearningCentrePage() {
  const [data, setData] = useState<LearningCentreResponse | null>(null);
  const [week, setWeek] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load all published lessons. Week filtering happens locally.
  const loadLessons = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await StudentService.getLearningCentre();

      setData(response as LearningCentreResponse);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => loadLessons());
  }, [loadLessons]);

  // Keep the complete list of lessons returned by the backend.
  const allLessons = data?.lessons ?? [];

  // Get unique week numbers and sort them in ascending order.
  const availableWeeks = useMemo(() => {
    return Array.from(
      new Set(
        allLessons
          .map((lesson) => Number(lesson.week_number))
          .filter(
            (weekNumber) => Number.isInteger(weekNumber) && weekNumber > 0,
          ),
      ),
    ).sort((a, b) => a - b);
  }, [allLessons]);

  // Ignore a selected week when refreshed data no longer contains it.
  const selectedWeek =
    week && (loading || availableWeeks.includes(Number(week))) ? week : "";

  // Filter the lessons without changing the available week options.
  const lessons = useMemo(() => {
    if (!selectedWeek) {
      return allLessons;
    }

    return allLessons.filter(
      (lesson) => lesson.week_number === Number(selectedWeek),
    );
  }, [allLessons, selectedWeek]);

  const completedCount = lessons.filter(
    (lesson) => lesson.progress.status === "COMPLETED",
  ).length;

  const inProgressCount = lessons.filter(
    (lesson) => lesson.progress.status === "IN_PROGRESS",
  ).length;

  const totalQuestions = lessons.reduce(
    (total, lesson) => total + lesson.questions_count,
    0,
  );

  return (
    <div className="min-h-screen space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[#3b71e8]">
            <BookOpen size={17} />
            Student Learning
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#1f1f1f] sm:text-3xl">
            Learning Centre
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-slate-500 sm:text-base">
            Explore your weekly lessons, understand important concepts, study
            solved examples and test what you have learned.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadLessons()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {/* Overview */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Available lessons</p>
            <BookOpen className="text-[#3b71e8]" size={20} />
          </div>

          <p className="mt-3 text-3xl font-bold text-[#1f1f1f]">
            {loading ? "—" : lessons.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Completed</p>
            <CheckCircle2 className="text-green-600" size={20} />
          </div>

          <p className="mt-3 text-3xl font-bold text-[#1f1f1f]">
            {loading ? "—" : completedCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">In progress</p>
            <Clock3 className="text-orange-500" size={20} />
          </div>

          <p className="mt-3 text-3xl font-bold text-[#1f1f1f]">
            {loading ? "—" : inProgressCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Practice questions</p>
            <FileQuestion className="text-[#3b71e8]" size={20} />
          </div>

          <p className="mt-3 text-3xl font-bold text-[#1f1f1f]">
            {loading ? "—" : totalQuestions}
          </p>
        </div>
      </div>

      {/* Class and filter */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Your current class
          </p>

          <p className="mt-1 font-semibold text-[#1f1f1f]">
            {data?.class_name || (loading ? "Loading..." : "Class unavailable")}
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label
            htmlFor="learning-week"
            className="text-sm font-medium text-slate-600"
          >
            Filter by week
          </label>

          <select
            id="learning-week"
            value={selectedWeek}
            onChange={(event) => setWeek(event.target.value)}
            disabled={loading || availableWeeks.length === 0}
            className="min-w-40 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#3b71e8] focus:ring-2 focus:ring-[#3b71e8]/10 disabled:cursor-not-allowed disabled:bg-slate-50"
          >
            <option value="">All weeks</option>

            {availableWeeks.map((weekNumber) => (
              <option key={weekNumber} value={weekNumber}>
                Week {weekNumber}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 shrink-0 text-red-600" size={19} />
            <p className="text-sm text-red-700">{error}</p>
          </div>

          <button
            type="button"
            onClick={() => void loadLessons()}
            disabled={loading}
            className="text-sm font-semibold text-red-700 hover:underline disabled:opacity-50"
          >
            Try again
          </button>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="h-4 w-24 rounded bg-slate-100" />
              <div className="mt-4 h-6 w-3/4 rounded bg-slate-100" />
              <div className="mt-3 h-4 w-full rounded bg-slate-100" />
              <div className="mt-2 h-4 w-2/3 rounded bg-slate-100" />
              <div className="mt-6 h-10 rounded-lg bg-slate-100" />
            </div>
          ))}
        </div>
      )}

      {/* Custom class notice */}
      {!loading && !error && data?.custom_class && (
        <div className="rounded-xl border border-orange-200 bg-orange-50 p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-1 shrink-0 text-orange-600" />

            <div>
              <h2 className="font-semibold text-orange-900">
                Learning Centre not configured
              </h2>

              <p className="mt-1 text-sm leading-6 text-orange-800">
                {data.message ||
                  "Learning Centre content has not been configured for this class yet. Please contact your school administrator."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Lessons */}
      {!loading && !error && !data?.custom_class && lessons.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#1f1f1f]">Your lessons</h2>

              <p className="mt-1 text-sm text-slate-500">
                {selectedWeek
                  ? `Showing lessons for Week ${selectedWeek}.`
                  : "Select a lesson to start learning."}
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {lessons.map((lesson) => (
              <article
                key={lesson.content_id}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[#3b71e8]/40 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#3b71e8]">
                    Week {lesson.week_number}
                  </span>

                  <span
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium ${statusStyle(
                      lesson.progress.status,
                    )}`}
                  >
                    {statusLabel(lesson.progress.status)}
                  </span>
                </div>

                <h3 className="mt-4 text-lg font-bold text-[#1f1f1f]">
                  {lesson.title}
                </h3>

                {lesson.topic && (
                  <p className="mt-1 text-sm font-medium text-[#3b71e8]">
                    {lesson.topic}
                  </p>
                )}

                <p className="mt-3 line-clamp-3 flex-1 text-sm leading-6 text-slate-500">
                  {lesson.introduction}
                </p>

                <div className="mt-5 grid grid-cols-3 gap-2 border-y border-slate-100 py-4">
                  <div>
                    <p className="text-lg font-bold text-[#1f1f1f]">
                      {lesson.sections_count}
                    </p>
                    <p className="text-xs text-slate-500">Sections</p>
                  </div>

                  <div>
                    <p className="text-lg font-bold text-[#1f1f1f]">
                      {lesson.examples_count}
                    </p>
                    <p className="text-xs text-slate-500">Examples</p>
                  </div>

                  <div>
                    <p className="text-lg font-bold text-[#1f1f1f]">
                      {lesson.questions_count}
                    </p>
                    <p className="text-xs text-slate-500">Questions</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <div>
                    {lesson.progress.score !== null && (
                      <p className="text-xs text-slate-500">
                        Practice score:{" "}
                        <span className="font-semibold text-[#1f1f1f]">
                          {lesson.progress.score}%
                        </span>
                      </p>
                    )}
                  </div>

                  <Link
                    href={`/student/learning-centre/${lesson.content_id}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#3b71e8] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2d5fc9]"
                  >
                    {lesson.progress.status === "NOT_STARTED"
                      ? "Start lesson"
                      : lesson.progress.status === "COMPLETED"
                        ? "Review lesson"
                        : "Continue"}

                    <ChevronRight size={16} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Empty state */}
      {!loading && !error && !data?.custom_class && lessons.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50">
            <GraduationCap className="text-[#3b71e8]" size={27} />
          </div>

          <h2 className="mt-4 text-lg font-bold text-[#1f1f1f]">
            {selectedWeek
              ? "No lessons available for this week"
              : "No published lessons yet"}
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            {selectedWeek
              ? "There are currently no published learning materials for the selected week. Try another available week."
              : "Your learning materials will appear here once they have been prepared and published by your school."}
          </p>

          {selectedWeek && (
            <button
              type="button"
              onClick={() => setWeek("")}
              className="mt-4 rounded-lg bg-[#3b71e8] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2d5fc9]"
            >
              View all weeks
            </button>
          )}
        </div>
      )}

      {!loading && lessons.length > 0 && (
        <div className="flex items-center gap-2 rounded-xl bg-blue-50 p-4 text-sm text-blue-800">
          <Sparkles size={18} className="shrink-0" />

          <p>
            Learn at your own pace. Your lesson progress and practice activity
            are saved separately from your official school results.
          </p>
        </div>
      )}
    </div>
  );
}
