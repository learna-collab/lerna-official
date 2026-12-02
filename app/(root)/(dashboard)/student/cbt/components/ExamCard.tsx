"use client";

import Link from "next/link";

import {
  BookOpen,
  CheckCircle2,
  Clock3,
  Play,
  RotateCcw,
  Trophy,
  Users,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import type { StudentExam, ExamAttemptStatus } from "@/app/types/cbt";

interface ExamCardProps {
  exam: StudentExam;
}

const statusStyles: Record<
  ExamAttemptStatus,
  {
    label: string;
    className: string;
  }
> = {
  NOT_STARTED: {
    label: "Not Started",
    className: "bg-blue-100 text-blue-700",
  },
  IN_PROGRESS: {
    label: "In Progress",
    className: "bg-amber-100 text-amber-700",
  },
  COMPLETED: {
    label: "Completed",
    className: "bg-green-100 text-green-700",
  },
};

export default function ExamCard({ exam }: ExamCardProps) {
  const status = statusStyles[exam.attempt_status];

  return (
    <Card className="flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md">
      <CardHeader className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <Badge className={status.className}>{status.label}</Badge>

          <Badge variant="outline">{exam.assessment_label}</Badge>
        </div>

        <div>
          <h3 className="text-lg font-semibold">{exam.title}</h3>

          {exam.instructions && (
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
              {exam.instructions}
            </p>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <BookOpen className="h-4 w-4" />
          {exam.subject_name}
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Users className="h-4 w-4" />
          {exam.class_name}
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock3 className="h-4 w-4" />
          {exam.duration_minutes} minutes
        </div>

        <p className="text-sm text-muted-foreground">
          Questions: {exam.question_count}
        </p>

        <p className="text-sm text-muted-foreground">
          Total marks: {exam.total_marks}
        </p>

        <p className="text-sm text-muted-foreground">
          Contribution: {exam.contribution_marks} marks
        </p>

        <div className="space-y-1 text-sm text-muted-foreground">
          <p>Maximum attempts: {exam.max_attempts}</p>
          <p>Attempts used: {exam.attempts_used ?? 0}</p>
          <p>Attempts remaining: {exam.attempts_remaining ?? exam.max_attempts}</p>
          {(exam.attempts_used ?? 0) > 0 && (
            <p className="font-medium text-foreground">
              Highest score: {exam.highest_score ?? 0}/{exam.total_marks}
            </p>
          )}
        </div>
      </CardContent>

      <CardFooter>
        {exam.attempt_status === "NOT_STARTED" && (
          <Button asChild className="w-full">
            <Link href={`/student/cbt/take/${exam.id}?mode=start`}>
              <Play className="mr-2 h-4 w-4" />
              Start Examination
            </Link>
          </Button>
        )}

        {exam.attempt_status === "IN_PROGRESS" && (
          <Button asChild className="w-full">
            <Link href={`/student/cbt/take/${exam.id}?mode=resume`}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Resume Examination
            </Link>
          </Button>
        )}

        {exam.attempt_status === "COMPLETED" && (
          <div className="flex w-full flex-col gap-2">
            {exam.attempt_id ? (
              <Button asChild className="w-full" variant="outline">
                <Link href={`/student/cbt/result/${exam.attempt_id}`}>
                  <Trophy className="mr-2 h-4 w-4" />
                  View Latest Result
                </Link>
              </Button>
            ) : (
              <Button disabled className="w-full">
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Result Unavailable
              </Button>
            )}
            {(exam.attempts_remaining ?? 0) > 0 ? (
              <Button asChild className="w-full">
                <Link href={`/student/cbt/take/${exam.id}?mode=start`}>
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Retake Examination
                </Link>
              </Button>
            ) : (
              <p className="w-full text-center text-xs text-muted-foreground">
                Maximum attempts reached
              </p>
            )}
          </div>
        )}
      </CardFooter>
    </Card>
  );
}
