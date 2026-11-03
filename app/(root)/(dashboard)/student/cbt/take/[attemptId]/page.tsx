/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { CBTService } from "@/app/services/cbt.service";

import type { StudentExamAttempt, StudentQuestion } from "@/app/types/cbt";

import ExamTimer from "../components/ExamTimer";
import ProgressBar from "../components/ProgressBar";
import QuestionCard from "../components/QuestionCard";
import QuestionNavigator from "../components/QuestionNavigator";
import { MobileNavigator } from "../components/MobileNavigator";
import SubmitDialog from "../components/SubmitDialog";
import AutoSaveIndicator from "../components/AutoSaveIndicator";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface TakeExamPageProps {
  params: Promise<{
    attemptId: string;
  }>;

  searchParams: Promise<{
    mode?: "start" | "resume";
  }>;
}

export default function TakeExamPage({
  params,
  searchParams,
}: TakeExamPageProps) {
  // The route parameter contains an EXAM ID for both start and resume.
  const { attemptId: examId } = use(params);
  const { mode } = use(searchParams);

  const router = useRouter();

  // =====================================================
  // STATES
  // =====================================================

  const [attempt, setAttempt] = useState<StudentExamAttempt | null>(null);

  const [loading, setLoading] = useState(true);

  const [currentQuestion, setCurrentQuestion] = useState(0);

  // question_id -> option_id
  const [answers, setAnswers] = useState<Record<string, string>>({});

  // Auto-save
  const [saving, setSaving] = useState(false);

  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  const [saveError, setSaveError] = useState<string | null>(null);

  const [pendingSave, setPendingSave] = useState<{
    questionId: string;
    optionId: string;
  } | null>(null);

  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveInProgressRef = useRef(false);

  // Submission
  const [submitOpen, setSubmitOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const submittingRef = useRef(false);

  const hasAutoSubmitted = useRef(false);

  const loadStartedRef = useRef(false);

  // =====================================================
  // LOAD / START / RESUME ATTEMPT
  // =====================================================

  const loadAttempt = useCallback(async () => {
    try {
      setLoading(true);

      console.log("CBT EXAM ID:", examId);
      console.log("CBT ROUTE MODE:", mode);

      let response;

      if (mode === "resume") {
        response = await CBTService.resumeExam(examId);
      } else {
        response = await CBTService.startExam(examId);
      }

      console.log("CBT API RESPONSE:", response);
      console.log("CBT API DATA:", response?.data);

      if (!response?.success || !response?.data) {
        toast.error(response?.message || "Unable to load examination.");

        router.replace("/student/cbt");
        return;
      }

      const examAttempt: StudentExamAttempt = response.data;

      if (!Array.isArray(examAttempt.questions)) {
        throw new Error("Invalid examination questions response.");
      }

      setAttempt(examAttempt);

      // Restore previously saved answers.
      const initialAnswers: Record<string, string> = {};

      examAttempt.questions.forEach((question) => {
        if (question.selected_option_id) {
          initialAnswers[question.id] = question.selected_option_id;
        }
      });

      setAnswers(initialAnswers);

      // Restore the student's previous question position.
      const restoredQuestionIndex =
        examAttempt.questions.length > 0
          ? Math.max(
              0,
              Math.min(
                examAttempt.current_question_index ?? 0,
                examAttempt.questions.length - 1,
              ),
            )
          : 0;

      setCurrentQuestion(restoredQuestionIndex);

      setPendingSave(null);
      setLastSaved(null);
      setSaveError(null);

      hasAutoSubmitted.current = false;
      submittingRef.current = false;
    } catch (error: any) {
      console.error(
        "Failed to load examination:",
        error?.response?.data?.detail || error,
      );

      toast.error(
        error?.response?.data?.detail ||
          error?.response?.data?.message ||
          error?.message ||
          "Unable to reconnect to your examination.",
      );

      router.replace("/student/cbt");
    } finally {
      setLoading(false);
    }
  }, [examId, mode, router]);

  useEffect(() => {
    if (loadStartedRef.current) return;

    loadStartedRef.current = true;

    void loadAttempt();
  }, [loadAttempt]);

  // =====================================================
  // DERIVED VALUES
  // =====================================================

  const questions: StudentQuestion[] = useMemo(
    () => attempt?.questions ?? [],
    [attempt?.questions],
  );

  const totalQuestions = questions.length;

  const activeQuestion = questions[currentQuestion];

  const answeredCount = useMemo(
    () => Object.values(answers).filter(Boolean).length,
    [answers],
  );

  const answeredIndexes = useMemo(
    () =>
      questions.flatMap((question, index) =>
        answers[question.id] ? [index] : [],
      ),
    [questions, answers],
  );

  const isLastQuestion =
    totalQuestions > 0 && currentQuestion === totalQuestions - 1;

  const isFirstQuestion = currentQuestion === 0;

  // =====================================================
  // ANSWER SELECTION
  // =====================================================

  const handleSelectOption = useCallback(
    (questionId: string, optionId: string) => {
      setAnswers((previous) => ({
        ...previous,
        [questionId]: optionId,
      }));
    },
    [],
  );

  const onSelectOption = useCallback(
    (questionId: string, optionId: string) => {
      if (submittingRef.current) return;

      handleSelectOption(questionId, optionId);

      setPendingSave({
        questionId,
        optionId,
      });
    },
    [handleSelectOption],
  );

  // =====================================================
  // SAVE ANSWER
  // =====================================================

  const saveAnswer = useCallback(
    async (questionId: string, optionId: string) => {
      if (!attempt) return;

      // Prevent overlapping answer-save requests.
      if (saveInProgressRef.current) {
        throw new Error("An answer save is already in progress.");
      }

      saveInProgressRef.current = true;

      try {
        setSaving(true);
        setSaveError(null);

        await CBTService.submitAnswer({
          attempt_id: attempt.attempt_id,
          question_id: questionId,
          option_id: optionId,
        });

        setLastSaved(new Date());

        setPendingSave((previous) => {
          if (
            previous?.questionId === questionId &&
            previous.optionId === optionId
          ) {
            return null;
          }

          return previous;
        });
      } catch (error) {
        console.error("Failed to save answer:", error);

        setSaveError("Failed to save answer.");

        throw error;
      } finally {
        saveInProgressRef.current = false;
        setSaving(false);
      }
    },
    [attempt],
  );

  // =====================================================
  // DEBOUNCED AUTO-SAVE
  // =====================================================

  useEffect(() => {
    if (!pendingSave || !attempt || submitting) return;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      saveTimeoutRef.current = null;

      void saveAnswer(pendingSave.questionId, pendingSave.optionId).catch(
        () => {
          setSaveError("Failed to save answer.");
        },
      );
    }, 700);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
        saveTimeoutRef.current = null;
      }
    };
  }, [pendingSave, attempt, submitting, saveAnswer]);

  // =====================================================
  // QUESTION NAVIGATION
  // =====================================================

  const goToQuestion = useCallback(
    (index: number) => {
      if (index < 0 || index >= totalQuestions || submittingRef.current) {
        return;
      }

      setCurrentQuestion(index);

      if (attempt) {
        void CBTService.updateCurrentQuestion(attempt.attempt_id, index).catch(
          (error) => {
            console.error("Failed to update question position:", error);
          },
        );
      }

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    },
    [attempt, totalQuestions],
  );

  const nextQuestion = useCallback(() => {
    if (currentQuestion >= totalQuestions - 1) return;

    goToQuestion(currentQuestion + 1);
  }, [currentQuestion, totalQuestions, goToQuestion]);

  const previousQuestion = useCallback(() => {
    if (currentQuestion <= 0) return;

    goToQuestion(currentQuestion - 1);
  }, [currentQuestion, goToQuestion]);

  // =====================================================
  // KEYBOARD SHORTCUTS
  // =====================================================

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLSelectElement
      ) {
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        nextQuestion();
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        previousQuestion();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [nextQuestion, previousQuestion]);

  // =====================================================
  // FLUSH PENDING ANSWER BEFORE SUBMISSION
  // =====================================================

  const flushPendingSave = useCallback(async () => {
    if (!pendingSave) return true;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }

    // Wait for any currently running save to finish.
    while (saveInProgressRef.current) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }

    try {
      await saveAnswer(pendingSave.questionId, pendingSave.optionId);

      setPendingSave((previous) => {
        if (
          previous?.questionId === pendingSave.questionId &&
          previous.optionId === pendingSave.optionId
        ) {
          return null;
        }

        return previous;
      });

      return true;
    } catch {
      return false;
    }
  }, [pendingSave, saveAnswer]);

  // =====================================================
  // SUBMIT EXAM
  // =====================================================

  const submitExam = useCallback(async () => {
    if (!attempt || submittingRef.current) return;

    submittingRef.current = true;
    setSubmitting(true);

    try {
      // Save the latest answer before submitting.
      const saved = await flushPendingSave();

      if (!saved) {
        toast.error("Unable to save your latest answer. Please try again.");

        return;
      }

      const response = await CBTService.submitExam(attempt.attempt_id);

      if (!response?.success || !response?.data) {
        throw new Error(response?.message || "Examination submission failed.");
      }

      toast.success("Examination submitted successfully.");

      router.replace(`/student/cbt/result/${attempt.attempt_id}`);
    } catch (error: any) {
      console.error("Failed to submit examination:", error);

      toast.error(
        error?.response?.data?.detail ||
          error?.response?.data?.message ||
          error?.message ||
          "Unable to submit examination. Please try again.",
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
      setSubmitOpen(false);
    }
  }, [attempt, flushPendingSave, router]);

  // =====================================================
  // AUTOMATIC SUBMISSION WHEN TIME EXPIRES
  // =====================================================

  const handleTimeUp = useCallback(async () => {
    if (hasAutoSubmitted.current) return;

    hasAutoSubmitted.current = true;

    toast.warning("Time is up. Submitting examination...");

    await submitExam();

    // Allow another attempt if submission failed.
    // The exam timer itself should not trigger repeatedly.
  }, [submitExam]);

  // =====================================================
  // PREVENT ACCIDENTAL LEAVING DURING EXAMINATION
  // =====================================================

  useEffect(() => {
    if (!attempt || submitting) return;

    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();

      event.returnValue = "You have an ongoing examination.";
    };

    window.addEventListener("beforeunload", beforeUnload);

    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
    };
  }, [attempt, submitting]);

  // =====================================================
  // CLEANUP
  // =====================================================

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // =====================================================
  // LOADING STATE
  // =====================================================

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // =====================================================
  // EMPTY / INVALID EXAMINATION
  // =====================================================

  if (!attempt) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <Card className="p-8">Examination not found.</Card>
      </div>
    );
  }

  if (totalQuestions === 0) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <Card className="space-y-3 p-8">
          <h2 className="text-lg font-semibold">No questions available</h2>

          <p className="text-sm text-muted-foreground">
            This examination does not currently contain any questions.
          </p>

          <Button
            variant="outline"
            onClick={() => router.replace("/student/cbt")}
          >
            Return to Examinations
          </Button>
        </Card>
      </div>
    );
  }

  // =====================================================
  // PAGE
  // =====================================================

  return (
    <>
      <SubmitDialog
        open={submitOpen}
        answeredQuestions={answeredCount}
        totalQuestions={totalQuestions}
        submitting={submitting}
        onOpenChange={setSubmitOpen}
        onSubmit={() => void submitExam()}
      />

      <div className="mx-auto max-w-7xl space-y-6 p-4 lg:p-6">
        {/* Timer */}

        <ExamTimer
          remainingSeconds={attempt.remaining_seconds}
          durationMinutes={attempt.duration_minutes}
          onTimeUp={handleTimeUp}
        />

        {/* Progress */}

        <ProgressBar
          currentQuestion={currentQuestion + 1}
          totalQuestions={totalQuestions}
          answeredQuestions={answeredCount}
        />

        {/* Mobile Navigator */}

        <MobileNavigator
          totalQuestions={totalQuestions}
          currentQuestion={currentQuestion}
          answeredCount={answeredCount}
          answers={answers}
          questionIds={questions.map((question) => question.id)}
          onNavigate={goToQuestion}
        />

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          {/* LEFT CONTENT */}

          <div className="space-y-6">
            <AutoSaveIndicator
              saving={saving}
              lastSaved={lastSaved}
              error={saveError}
            />

            <QuestionCard
              question={activeQuestion}
              questionNumber={currentQuestion + 1}
              selectedOptionId={answers[activeQuestion.id]}
              onSelectOption={onSelectOption}
              disabled={submitting}
            />

            {/* Footer Navigation */}

            <Card className="p-5">
              <div className="flex items-center justify-between gap-3">
                <Button
                  variant="outline"
                  disabled={isFirstQuestion || submitting}
                  onClick={previousQuestion}
                >
                  Previous
                </Button>

                <div className="text-center text-sm text-muted-foreground">
                  Question{" "}
                  <span className="font-semibold">{currentQuestion + 1}</span>{" "}
                  of <span className="font-semibold">{totalQuestions}</span>
                </div>

                {isLastQuestion ? (
                  <Button
                    disabled={submitting}
                    onClick={() => setSubmitOpen(true)}
                  >
                    Review & Submit
                  </Button>
                ) : (
                  <Button disabled={submitting} onClick={nextQuestion}>
                    Next Question
                  </Button>
                )}
              </div>
            </Card>
          </div>

          {/* RIGHT SIDEBAR */}

          <div className="hidden lg:block">
            <QuestionNavigator
              totalQuestions={totalQuestions}
              currentQuestion={currentQuestion}
              answeredQuestions={answeredIndexes}
              onSelectQuestion={goToQuestion}
            />
          </div>
        </div>
      </div>
    </>
  );
}
