"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Lightbulb,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Upload,
  AlertTriangle,
  Eye,
  GraduationCap,
  BookMarked,
  ClipboardList,
} from "lucide-react";
import { toast } from "sonner";

import {
  SuperAdminLessonService,
  LessonResponse,
  LessonLearningContentResponse,
  LessonLearningDocument,
} from "@/app/services/super-admin-lesson.service";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { getDayLabel } from "@/lib/utils";

type SectionItem = {
  key: string;
  title: string;
  minutes: number;
  content?: string | null;
};

type WorkspaceTab = "overview" | "content" | "editor";

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function getStatusClass(status: string) {
  switch (status) {
    case "PUBLISHED":
      return "bg-green-100 text-green-700 border-green-200";
    case "REVIEWED":
      return "bg-blue-100 text-blue-700 border-blue-200";
    case "GENERATED":
      return "bg-amber-100 text-amber-700 border-amber-200";
    case "FAILED":
      return "bg-red-100 text-red-700 border-red-200";
    default:
      return "bg-muted text-muted-foreground";
  }
}

function RichSectionContent({ content }: { content?: string | null }) {
  if (!content) {
    return (
      <p className="text-sm italic text-muted-foreground">
        No content extracted for this section.
      </p>
    );
  }

  const isHtml = /<[a-z][\s\S]*>/i.test(content);

  if (isHtml) {
    return (
      <div
        className="prose prose-sm max-w-none prose-table:w-full prose-table:border-collapse prose-th:border prose-th:bg-gray-100 prose-th:p-2 prose-td:border prose-td:p-2 prose-ul:list-disc prose-ul:pl-6 prose-ol:list-decimal prose-ol:pl-6 prose-h1:text-2xl prose-h2:text-xl prose-h3:text-lg"
        dangerouslySetInnerHTML={{ __html: content }}
      />
    );
  }

  return (
    <div className="prose prose-sm max-w-none whitespace-pre-wrap leading-7">
      {content}
    </div>
  );
}

function ContentPreview({ content }: { content: LessonLearningDocument }) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border bg-blue-50/50 p-5 dark:bg-blue-950/20">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-blue-700 dark:text-blue-300">
          <BookOpen className="h-4 w-4" />
          Introduction
        </div>
        <h2 className="mb-2 text-xl font-bold">{content.title}</h2>
        <p className="whitespace-pre-wrap text-sm leading-7 text-muted-foreground">
          {content.introduction}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <GraduationCap className="h-5 w-5 text-brand-blue" />
            Learning Objectives
          </CardTitle>
        </CardHeader>
        <CardContent>
          {content.learning_objectives.length ? (
            <ul className="list-disc space-y-2 pl-5 text-sm leading-6">
              {content.learning_objectives.map((objective, index) => (
                <li key={index}>{objective}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No learning objectives provided.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <BookMarked className="h-5 w-5 text-brand-blue" />
          <h3 className="text-lg font-semibold">Lesson Explanations</h3>
        </div>

        {content.sections.length ? (
          content.sections.map((section, index) => (
            <Card key={index}>
              <CardHeader>
                <CardTitle className="text-base">
                  {index + 1}. {section.heading}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="whitespace-pre-wrap text-sm leading-7">
                  {section.explanation}
                </p>

                {section.key_points.length > 0 && (
                  <div className="rounded-lg bg-muted/50 p-4">
                    <p className="mb-2 text-sm font-semibold">Key Points</p>
                    <ul className="list-disc space-y-1 pl-5 text-sm">
                      {section.key_points.map((point, pointIndex) => (
                        <li key={pointIndex}>{point}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            No lesson explanations generated.
          </p>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-brand-blue" />
          <h3 className="text-lg font-semibold">Solved Examples</h3>
        </div>

        {content.solved_examples.length ? (
          content.solved_examples.map((example, index) => (
            <Card key={index}>
              <CardHeader>
                <CardTitle className="text-base">Example {index + 1}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div>
                  <p className="font-semibold">Question</p>
                  <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                    {example.question}
                  </p>
                </div>

                <Separator />

                <div>
                  <p className="font-semibold">Solution Steps</p>
                  <ol className="mt-2 list-decimal space-y-2 pl-5 text-muted-foreground">
                    {example.steps.map((step, stepIndex) => (
                      <li key={stepIndex}>{step}</li>
                    ))}
                  </ol>
                </div>

                <div className="rounded-lg bg-green-50 p-3 dark:bg-green-950/20">
                  <p className="font-semibold text-green-700 dark:text-green-400">
                    Answer
                  </p>
                  <p className="mt-1">{example.answer}</p>
                </div>

                <p className="whitespace-pre-wrap text-muted-foreground">
                  {example.explanation}
                </p>
              </CardContent>
            </Card>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            No solved examples generated.
          </p>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-brand-blue" />
          <h3 className="text-lg font-semibold">Practice Questions</h3>
        </div>

        {content.practice_questions.length ? (
          content.practice_questions.map((question, index) => (
            <Card key={question.question_id || index}>
              <CardContent className="space-y-3 pt-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">Question {index + 1}</p>
                  <Badge variant="outline">
                    {question.question_type.replaceAll("_", " ")}
                  </Badge>
                </div>

                <p className="whitespace-pre-wrap text-sm leading-6">
                  {question.question}
                </p>

                {question.options.length > 0 && (
                  <div className="space-y-2">
                    {question.options.map((option, optionIndex) => (
                      <div
                        key={optionIndex}
                        className="rounded-lg border px-3 py-2 text-sm"
                      >
                        {String.fromCharCode(65 + optionIndex)}. {option}
                      </div>
                    ))}
                  </div>
                )}

                <div className="rounded-lg bg-muted/50 p-3 text-sm">
                  <p>
                    <strong>Correct answer:</strong> {question.correct_answer}
                  </p>
                  <p className="mt-2 text-muted-foreground">
                    {question.explanation}
                  </p>
                  {question.hint && (
                    <p className="mt-2">
                      <strong>Hint:</strong> {question.hint}
                    </p>
                  )}
                </div>

                <p className="text-xs text-muted-foreground">
                  {question.marks} mark(s)
                </p>
              </CardContent>
            </Card>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            No practice questions generated.
          </p>
        )}
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Learning Activities</h3>

        {content.activities.length ? (
          content.activities.map((activity, index) => (
            <Card key={index}>
              <CardContent className="space-y-2 pt-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{activity.title}</p>
                  <Badge variant="secondary">
                    {activity.activity_type.replaceAll("_", " ")}
                  </Badge>
                </div>
                <p className="whitespace-pre-wrap text-sm">
                  {activity.instructions}
                </p>
                <p className="text-sm text-muted-foreground">
                  <strong>Expected outcome:</strong> {activity.expected_outcome}
                </p>
              </CardContent>
            </Card>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            No activities generated.
          </p>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Glossary</CardTitle>
        </CardHeader>
        <CardContent>
          {content.glossary.length ? (
            <div className="space-y-3">
              {content.glossary.map((item, index) => (
                <div key={index}>
                  <p className="font-semibold">{item.term}</p>
                  <p className="text-sm text-muted-foreground">
                    {item.meaning}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No glossary items generated.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="rounded-xl border bg-muted/30 p-5">
        <h3 className="mb-2 font-semibold">Lesson Summary</h3>
        <p className="whitespace-pre-wrap text-sm leading-7">
          {content.summary}
        </p>
      </div>

      {content.generation_warnings.length > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 dark:bg-amber-950/20">
          <div className="mb-2 flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            Generation Warnings
          </div>
          <ul className="list-disc space-y-1 pl-5 text-sm text-amber-900 dark:text-amber-200">
            {content.generation_warnings.map((warning, index) => (
              <li key={index}>{warning}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function SuperAdminLessonDetailPage() {
  const params = useParams();
  const lessonId = params.lessonId as string;

  const [lesson, setLesson] = useState<LessonResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // Existing ALF viewer state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);

  // AI Learning Centre state
  const [versions, setVersions] = useState<LessonLearningContentResponse[]>([]);
  const [selectedContent, setSelectedContent] =
    useState<LessonLearningContentResponse | null>(null);

  const [loadingVersions, setLoadingVersions] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [savingReview, setSavingReview] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("overview");

  const [editorValue, setEditorValue] = useState("");
  const [editorError, setEditorError] = useState("");
  const [reviewNotes, setReviewNotes] = useState("");
  const [previousSelectedContent, setPreviousSelectedContent] =
    useState(selectedContent);

  if (selectedContent !== previousSelectedContent) {
    setPreviousSelectedContent(selectedContent);
    setEditorValue(
      selectedContent ? JSON.stringify(selectedContent.content, null, 2) : "",
    );
    setEditorError("");
    setReviewNotes(selectedContent?.review_notes ?? "");
  }

  const loadLesson = useCallback(async () => {
    try {
      setLoading(true);
      const data = await SuperAdminLessonService.getLesson(lessonId);
      setLesson(data);
    } catch (error: any) {
      toast.error(error?.response?.data?.detail ?? "Failed to load lesson.");
    } finally {
      setLoading(false);
    }
  }, [lessonId]);

  const loadVersions = useCallback(async () => {
    try {
      setLoadingVersions(true);

      const data =
        await SuperAdminLessonService.getLessonLearningVersions(lessonId);

      const sorted = [...data].sort((a, b) => b.version - a.version);

      setVersions(sorted);

      setSelectedContent((previous) => {
        if (previous) {
          const refreshed = sorted.find((item) => item.id === previous.id);
          if (refreshed) return refreshed;
        }

        return sorted[0] ?? null;
      });
    } catch (error: any) {
      toast.error(
        error?.response?.data?.detail ??
          "Could not load learning content versions.",
      );
    } finally {
      setLoadingVersions(false);
    }
  }, [lessonId]);

  useEffect(() => {
    if (!lessonId) return;
    void Promise.resolve().then(() => loadLesson());
    void Promise.resolve().then(() => loadVersions());
  }, [lessonId, loadLesson, loadVersions]);

  const sections = useMemo<SectionItem[]>(() => {
    if (!lesson) return [];

    return [
      {
        key: "independent_reading",
        title: "Independent Reading",
        minutes: 7,
        content: lesson.alf?.independent_reading,
      },
      {
        key: "mini_lesson",
        title: "Mini Lesson",
        minutes: 7,
        content: lesson.alf?.mini_lesson,
      },
      {
        key: "case_study",
        title: "Case Study",
        minutes: 7,
        content: lesson.alf?.case_study,
      },
      {
        key: "project_based_learning",
        title: "Project Based Learning",
        minutes: 17,
        content: lesson.alf?.project_based_learning,
      },
      {
        key: "evaluation",
        title: "Evaluation",
        minutes: 2,
        content: lesson.alf?.evaluation,
      },
    ];
  }, [lesson]);

  const currentSection = sections[currentIndex];

  // Existing informational ALF timer
  useEffect(() => {
    if (!currentSection) return;

    const totalSeconds = currentSection.minutes * 60;

    queueMicrotask(() => {
      setTimeLeft(totalSeconds);
    });

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentIndex, currentSection]);

  const handleGenerate = async () => {
    if (!lessonId) return;

    try {
      setGenerating(true);

      const generated =
        await SuperAdminLessonService.generateLearningContent(lessonId);

      toast.success(`Learning content version ${generated.version} generated.`);

      await loadVersions();

      setSelectedContent(generated);
      setActiveTab("overview");
    } catch (error: any) {
      toast.error(
        error?.response?.data?.detail ?? "Failed to generate learning content.",
      );
      console.log(error?.response?.data);
    } finally {
      setGenerating(false);
    }
  };

  const handleSelectVersion = async (contentId: string) => {
    try {
      const data = await SuperAdminLessonService.getLearningContent(contentId);

      setSelectedContent(data);
      setActiveTab("overview");
    } catch (error: any) {
      toast.error(
        error?.response?.data?.detail ?? "Failed to load this version.",
      );
    }
  };

  const validateDocument = (
    value: unknown,
  ): value is LessonLearningDocument => {
    if (!value || typeof value !== "object") return false;

    const document = value as Record<string, unknown>;

    const requiredStrings = ["title", "introduction", "summary"];

    for (const key of requiredStrings) {
      if (typeof document[key] !== "string") return false;
    }

    const requiredArrays = [
      "learning_objectives",
      "sections",
      "solved_examples",
      "practice_questions",
      "activities",
      "glossary",
      "generation_warnings",
    ];

    for (const key of requiredArrays) {
      if (!Array.isArray(document[key])) return false;
    }

    if (
      !["COMPLETE", "PARTIAL", "INSUFFICIENT"].includes(
        String(document.source_coverage),
      )
    ) {
      return false;
    }

    return true;
  };

  const handleReview = async () => {
    if (!selectedContent) return;

    try {
      setEditorError("");

      let parsed: unknown;

      try {
        parsed = JSON.parse(editorValue);
      } catch {
        setEditorError("Invalid JSON. Correct the formatting before saving.");
        toast.error("Please correct the JSON before reviewing.");
        return;
      }

      if (!validateDocument(parsed)) {
        setEditorError(
          "The document does not match the required learning content structure.",
        );
        toast.error("The learning document structure is invalid.");
        return;
      }

      setSavingReview(true);

      const updated = await SuperAdminLessonService.reviewLearningContent(
        selectedContent.id,
        parsed,
        reviewNotes.trim() || undefined,
      );

      setSelectedContent(updated);

      await loadVersions();

      toast.success("Learning content reviewed and saved.");
      setActiveTab("overview");
    } catch (error: any) {
      toast.error(
        error?.response?.data?.detail ?? "Failed to save reviewed content.",
      );
    } finally {
      setSavingReview(false);
    }
  };

  const handlePublish = async () => {
    if (!selectedContent) return;

    if (selectedContent.status !== "REVIEWED") {
      toast.error("Review the learning content before publishing.");
      return;
    }

    if (
      !window.confirm(
        "Publish this learning content? Students will be able to access it.",
      )
    ) {
      return;
    }

    try {
      setPublishing(true);

      const updated = await SuperAdminLessonService.publishLearningContent(
        selectedContent.id,
      );

      setSelectedContent(updated);

      await loadVersions();

      toast.success("Learning content published successfully.");
    } catch (error: any) {
      toast.error(
        error?.response?.data?.detail ?? "Failed to publish learning content.",
      );
    } finally {
      setPublishing(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (!lesson || !currentSection) {
    return (
      <div className="mx-auto max-w-3xl p-6 text-center">
        <h2 className="text-xl font-semibold">Lesson not found</h2>
        <Button asChild className="mt-4">
          <Link href="/admin/lessons">Back to Lessons</Link>
        </Button>
      </div>
    );
  }

  const totalSeconds = currentSection.minutes * 60;
  const progress = ((totalSeconds - timeLeft) / totalSeconds) * 100;
  const isLast = currentIndex === sections.length - 1;

  const isEditable =
    selectedContent?.status === "GENERATED" ||
    selectedContent?.status === "REVIEWED";

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-4 sm:p-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Button asChild variant="outline" size="sm" className="w-fit">
          <Link href="/admin/lessons">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Lessons
          </Link>
        </Button>

        {lesson.file_url && (
          <Button asChild variant="outline" size="sm">
            <a href={lesson.file_url} target="_blank" rel="noopener noreferrer">
              <FileText className="mr-2 h-4 w-4" />
              View Original Lesson File
            </a>
          </Button>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">Week {lesson.week_number}</Badge>
          <Badge variant="secondary">{lesson.class_name}</Badge>
          <Badge variant="secondary">{lesson.subject_name}</Badge>
        </div>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {lesson.title}
        </h1>

        <p className="text-sm text-muted-foreground">
          {lesson.topic} • {getDayLabel(lesson.lesson_day)}
        </p>
      </div>

      {/* =====================================================
          EXISTING ALF LESSON VIEWER
      ====================================================== */}

      <section className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold">Existing ALF Lesson Notes</h2>
            <p className="text-sm text-muted-foreground">
              Your original lesson structure remains unchanged.
            </p>
          </div>

          <Badge variant="outline">
            Section {currentIndex + 1} of {sections.length}
          </Badge>
        </div>

        <Card className="border-2 border-brand-blue/20">
          <CardHeader className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-xl">
                  {currentSection.title}
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Recommended time: {currentSection.minutes} minutes
                </p>
              </div>

              <div className="inline-flex items-center gap-2 rounded-full bg-muted px-4 py-2 text-sm font-semibold">
                <Clock className="h-4 w-4" />
                {formatTime(timeLeft)}
              </div>
            </div>

            <Progress value={progress} className="h-2" />

            <p className="text-xs text-muted-foreground">
              The timer is a guide only. You may move to any section at any
              time.
            </p>
          </CardHeader>

          <CardContent>
            <div className="rounded-xl border bg-background p-4 sm:p-6">
              <RichSectionContent content={currentSection.content} />
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button
            variant="outline"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((prev) => Math.max(prev - 1, 0))}
          >
            Previous Section
          </Button>

          {isLast ? (
            <Button variant="outline" onClick={() => setCurrentIndex(0)}>
              Restart ALF Sections
            </Button>
          ) : (
            <Button onClick={() => setCurrentIndex((prev) => prev + 1)}>
              Next Section
            </Button>
          )}
        </div>

        <div className="rounded-xl border bg-card p-4">
          <p className="mb-3 text-sm font-medium">Jump to section</p>
          <div className="flex flex-wrap gap-2">
            {sections.map((section, index) => (
              <Button
                key={section.key}
                variant={index === currentIndex ? "default" : "outline"}
                size="sm"
                onClick={() => setCurrentIndex(index)}
              >
                {section.title}
              </Button>
            ))}
          </div>
        </div>
      </section>

      <Separator />

      {/* =====================================================
          AI LEARNING CENTRE
      ====================================================== */}

      <section className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-brand-blue dark:bg-blue-950/40">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold">AI Learning Centre</h2>
                <p className="text-sm text-muted-foreground">
                  Create student-friendly learning materials from this uploaded
                  lesson.
                </p>
              </div>
            </div>
          </div>

          <Button
            onClick={handleGenerate}
            disabled={generating}
            className="w-full gap-2 sm:w-auto"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {generating
              ? "Generating..."
              : versions.length
                ? "Generate New Version"
                : "Generate Learning Content"}
          </Button>
        </div>

        <Card>
          <CardContent className="grid gap-4 p-4 sm:grid-cols-3 sm:p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-blue-100 p-2 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Generated versions
                </p>
                <p className="text-xl font-bold">{versions.length}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-amber-100 p-2 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                <History className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Latest version</p>
                <p className="text-xl font-bold">
                  {versions.length
                    ? `v${Math.max(...versions.map((v) => v.version))}`
                    : "—"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-green-100 p-2 text-green-700 dark:bg-green-950/40 dark:text-green-300">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Published versions
                </p>
                <p className="text-xl font-bold">
                  {versions.filter((v) => v.status === "PUBLISHED").length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {loadingVersions ? (
          <Skeleton className="h-40 w-full" />
        ) : (
          <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
            {/* Version history */}
            <Card className="h-fit">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <History className="h-4 w-4" />
                  Version History
                </CardTitle>
                <CardDescription>
                  Select a version to inspect or manage.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-2">
                {versions.length ? (
                  versions.map((version) => (
                    <button
                      key={version.id}
                      type="button"
                      onClick={() => handleSelectVersion(version.id)}
                      className={`w-full rounded-lg border p-3 text-left transition-colors ${
                        selectedContent?.id === version.id
                          ? "border-brand-blue bg-brand-blue/5"
                          : "hover:bg-muted/50"
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="font-semibold">
                          Version {version.version}
                        </span>
                        <Badge
                          className={getStatusClass(version.status)}
                          variant="outline"
                        >
                          {version.status}
                        </Badge>
                      </div>
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        {version.content.title}
                      </p>
                      {version.published_at && (
                        <p className="mt-2 text-xs text-muted-foreground">
                          Published{" "}
                          {new Date(version.published_at).toLocaleDateString()}
                        </p>
                      )}
                    </button>
                  ))
                ) : (
                  <div className="rounded-lg border border-dashed p-5 text-center">
                    <Sparkles className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
                    <p className="text-sm font-medium">No AI content yet</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Generate content from this lesson to get started.
                    </p>
                  </div>
                )}

                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={loadVersions}
                  disabled={loadingVersions}
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Refresh versions
                </Button>
              </CardContent>
            </Card>

            {/* Selected content workspace */}
            <div className="min-w-0 space-y-4">
              {!selectedContent ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center px-5 py-16 text-center">
                    <div className="mb-4 rounded-full bg-blue-100 p-4 text-brand-blue dark:bg-blue-950/40">
                      <Sparkles className="h-8 w-8" />
                    </div>
                    <h3 className="text-lg font-semibold">
                      Build your learning material
                    </h3>
                    <p className="mt-2 max-w-md text-sm text-muted-foreground">
                      Generate an age-appropriate lesson with explanations,
                      worked examples, practice questions and activities based
                      on the uploaded source document.
                    </p>
                    <Button
                      className="mt-5"
                      onClick={handleGenerate}
                      disabled={generating}
                    >
                      {generating ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="mr-2 h-4 w-4" />
                      )}
                      Generate Learning Content
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <>
                  <Card>
                    <CardContent className="space-y-4 p-4 sm:p-5">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-lg font-bold">
                              {selectedContent.content.title}
                            </h3>
                            <Badge
                              variant="outline"
                              className={getStatusClass(selectedContent.status)}
                            >
                              {selectedContent.status}
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Version {selectedContent.version}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant={
                              activeTab === "overview" ? "default" : "outline"
                            }
                            onClick={() => setActiveTab("overview")}
                          >
                            <Eye className="mr-1 h-4 w-4" />
                            Preview
                          </Button>

                          <Button
                            size="sm"
                            variant={
                              activeTab === "content" ? "default" : "outline"
                            }
                            onClick={() => setActiveTab("content")}
                          >
                            <BookOpen className="mr-1 h-4 w-4" />
                            Content
                          </Button>

                          <Button
                            size="sm"
                            variant={
                              activeTab === "editor" ? "default" : "outline"
                            }
                            onClick={() => setActiveTab("editor")}
                            disabled={!isEditable}
                          >
                            <FileText className="mr-1 h-4 w-4" />
                            Edit
                          </Button>
                        </div>
                      </div>

                      <Separator />

                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="text-muted-foreground">
                          Source coverage:
                        </span>
                        <Badge
                          variant="outline"
                          className={
                            selectedContent.content.source_coverage ===
                            "COMPLETE"
                              ? "border-green-200 bg-green-50 text-green-700"
                              : selectedContent.content.source_coverage ===
                                  "PARTIAL"
                                ? "border-amber-200 bg-amber-50 text-amber-700"
                                : "border-red-200 bg-red-50 text-red-700"
                          }
                        >
                          {selectedContent.content.source_coverage}
                        </Badge>
                      </div>

                      {selectedContent.status === "PUBLISHED" && (
                        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950/20 dark:text-green-300">
                          <CheckCircle2 className="mr-2 inline h-4 w-4" />
                          This version is published and available to eligible
                          students.
                        </div>
                      )}

                      {selectedContent.status === "FAILED" && (
                        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/20 dark:text-red-300">
                          This generation failed. Generate a new version from
                          the lesson source.
                        </div>
                      )}

                      {selectedContent.content.source_coverage ===
                        "INSUFFICIENT" && (
                        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/20 dark:text-red-300">
                          <AlertTriangle className="mr-2 inline h-4 w-4" />
                          Source coverage is insufficient. Check the warnings
                          and original lesson before approving this material.
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        {selectedContent.status === "REVIEWED" && (
                          <Button
                            onClick={handlePublish}
                            disabled={publishing}
                            className="gap-2"
                          >
                            {publishing ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Upload className="h-4 w-4" />
                            )}
                            Publish to Students
                          </Button>
                        )}

                        {selectedContent.status === "GENERATED" && (
                          <Button
                            variant="outline"
                            onClick={() => setActiveTab("editor")}
                            className="gap-2"
                          >
                            <FileText className="h-4 w-4" />
                            Review and Edit
                          </Button>
                        )}

                        {selectedContent.status === "PUBLISHED" && (
                          <p className="text-xs text-muted-foreground">
                            Published versions are preserved. Generate a new
                            version if further changes are needed.
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {activeTab === "overview" && (
                    <ContentPreview content={selectedContent.content} />
                  )}

                  {activeTab === "content" && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">
                          Learning Content Summary
                        </CardTitle>
                        <CardDescription>
                          Overview of the generated learning materials.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="grid gap-3 sm:grid-cols-2">
                        {[
                          {
                            label: "Learning sections",
                            value: selectedContent.content.sections.length,
                          },
                          {
                            label: "Solved examples",
                            value:
                              selectedContent.content.solved_examples.length,
                          },
                          {
                            label: "Practice questions",
                            value:
                              selectedContent.content.practice_questions.length,
                          },
                          {
                            label: "Activities",
                            value: selectedContent.content.activities.length,
                          },
                          {
                            label: "Glossary terms",
                            value: selectedContent.content.glossary.length,
                          },
                          {
                            label: "Learning objectives",
                            value:
                              selectedContent.content.learning_objectives
                                .length,
                          },
                        ].map((item) => (
                          <div
                            key={item.label}
                            className="rounded-lg border p-4"
                          >
                            <p className="text-sm text-muted-foreground">
                              {item.label}
                            </p>
                            <p className="mt-1 text-2xl font-bold">
                              {item.value}
                            </p>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  )}

                  {activeTab === "editor" && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                          <FileText className="h-5 w-5" />
                          Edit Learning Document
                        </CardTitle>
                        <CardDescription>
                          Edit the complete structured learning document. Keep
                          the existing field names and valid JSON format. The
                          document is validated before review.
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="space-y-4">
                        {!isEditable ? (
                          <div className="rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">
                            This version can no longer be edited because its
                            status is {selectedContent.status}. Generate a new
                            version to make further changes.
                          </div>
                        ) : (
                          <>
                            <div className="space-y-2">
                              <label
                                htmlFor="learning-content-json"
                                className="text-sm font-medium"
                              >
                                Learning document JSON
                              </label>
                              <textarea
                                id="learning-content-json"
                                value={editorValue}
                                onChange={(event) => {
                                  setEditorValue(event.target.value);
                                  setEditorError("");
                                }}
                                spellCheck={false}
                                className="min-h-[500px] w-full resize-y rounded-lg border bg-background p-4 font-mono text-xs leading-6 outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                              />
                              {editorError && (
                                <p className="text-sm text-red-600">
                                  {editorError}
                                </p>
                              )}
                            </div>

                            <div className="space-y-2">
                              <label
                                htmlFor="review-notes"
                                className="text-sm font-medium"
                              >
                                Review notes (optional)
                              </label>
                              <textarea
                                id="review-notes"
                                value={reviewNotes}
                                onChange={(event) =>
                                  setReviewNotes(event.target.value)
                                }
                                rows={3}
                                placeholder="Add notes about the review..."
                                className="w-full rounded-lg border bg-background p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                              />
                            </div>

                            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  setEditorValue(
                                    JSON.stringify(
                                      selectedContent.content,
                                      null,
                                      2,
                                    ),
                                  );
                                  setEditorError("");
                                }}
                              >
                                Reset Changes
                              </Button>

                              <Button
                                type="button"
                                onClick={handleReview}
                                disabled={savingReview}
                                className="gap-2"
                              >
                                {savingReview ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Save className="h-4 w-4" />
                                )}
                                Save and Mark as Reviewed
                              </Button>
                            </div>
                          </>
                        )}
                      </CardContent>
                    </Card>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
