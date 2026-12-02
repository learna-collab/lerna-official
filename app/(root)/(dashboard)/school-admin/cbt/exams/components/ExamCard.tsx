"use client";

import { useState } from "react";

import Link from "next/link";

import { useRouter } from "next/navigation";

import { toast } from "sonner";

import {
  Clock3,
  MoreVertical,
  Pencil,
  Eye,
  CheckCircle2,
  Trash2,
  Loader2,
  GraduationCap,
  BookOpen,
} from "lucide-react";

import { CBTService } from "@/app/services/cbt.service";
import { Exam } from "@/app/types/cbt";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import DeleteExamDialog from "./DeleteExamDialog";

interface ExamCardProps {
  exam: Exam;
  onRefresh: () => void;
}

export function ExamCard({ exam, onRefresh }: ExamCardProps) {
  const router = useRouter();

  const [publishing, setPublishing] = useState(false);

  const [deleting, setDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  async function handlePublish() {
    try {
      setPublishing(true);

      const response = await CBTService.publishExam(exam.id);

      if (!response.success) {
        toast.error(response.message);
        return;
      }

      toast.success("Exam published successfully.");

      onRefresh();
    } catch {
      toast.error("Failed to publish exam.");
    } finally {
      setPublishing(false);
    }
  }

  async function handleDelete() {
    try {
      setDeleting(true);

      const response = await CBTService.deleteExam(exam.id);

      if (!response.success) {
        toast.error(response.message);
        return;
      }

      toast.success("Exam deleted.");
      setDeleteDialogOpen(false);
      onRefresh();
    } catch (error: any) {
      toast.error(
        error?.response?.data?.detail ?? "Unable to delete exam.",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Card className="group flex h-full flex-col border transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl">
      <CardHeader className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-2">
            <CardTitle className="line-clamp-2 text-lg">{exam.title}</CardTitle>

            <CardDescription className="line-clamp-2">
              {exam.instructions || "No instructions provided."}
            </CardDescription>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="ghost" aria-label="Examination actions">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem asChild>
                <Link href={`/school-admin/cbt/exams/${exam.id}`}>
                  <Eye className="mr-2 h-4 w-4" />
                  View Examination
                </Link>
              </DropdownMenuItem>
              {!exam.is_published && (
                <>
                  <DropdownMenuItem disabled={publishing} onSelect={(event) => {
                    event.preventDefault();
                    void handlePublish();
                  }}>
                    {publishing ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="mr-2 h-4 w-4 text-green-600" />
                    )}
                    Publish Examination
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={`/school-admin/cbt/exams/${exam.id}/edit`}>
                      <Pencil className="mr-2 h-4 w-4" />
                      Edit Examination
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={`/school-admin/cbt/exams/${exam.id}/questions`}>
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Manage Questions
                    </Link>
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                disabled={deleting}
                onSelect={(event) => {
                  event.preventDefault();
                  setDeleteDialogOpen(true);
                }}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Examination
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Class and Subject */}
        <div className="grid grid-cols-2 gap-3 rounded-lg border bg-muted/30 p-3">
          <div className="flex min-w-0 items-start gap-2">
            <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-primary" />

            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Class</p>
              <p className="truncate text-sm font-semibold">
                {exam.school_class?.name ?? "Class unavailable"}
              </p>
            </div>
          </div>

          <div className="flex min-w-0 items-start gap-2">
            <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-primary" />

            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Subject</p>
              <p className="truncate text-sm font-semibold">
                {exam.subject?.name ?? "Subject unavailable"}
              </p>
            </div>
          </div>
        </div>

        {/* Assessment Status and Contribution */}
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={exam.is_published ? "default" : "secondary"}>
            {exam.is_published ? "Published" : "Draft"}
          </Badge>

          <Badge variant="outline">{exam.total_marks} Raw Marks</Badge>

          <Badge variant="secondary">{exam.assessment_label}</Badge>

          <Badge variant="outline">
            {exam.contribution_marks}/100 Contribution
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-5">
        <div className="grid grid-cols-2 gap-4 rounded-xl bg-muted/40 p-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Duration
            </p>

            <div className="mt-2 flex items-center gap-2 font-semibold">
              <Clock3 className="h-4 w-4 text-primary" />
              {exam.duration_minutes} mins
            </div>
          </div>

          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Total Marks
            </p>

            <p className="mt-2 font-semibold">{exam.total_marks}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Maximum Attempts
            </p>
            <p className="mt-2 font-semibold">{exam.max_attempts}</p>
          </div>
        </div>
        <div className="rounded-xl border bg-primary/5 p-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-primary" />

            <div className="space-y-2">
              <p className="font-medium">Examination Status</p>

              <p className="text-sm leading-relaxed text-muted-foreground">
                {exam.is_published
                  ? "This examination has been published and is available for students."
                  : "This examination is still in draft mode and cannot be accessed by students until it is published."}
              </p>
            </div>
          </div>
        </div>
      </CardContent>

      <DeleteExamDialog
        open={deleteDialogOpen}
        loading={deleting}
        title="Delete examination?"
        description={`You are about to permanently delete ${exam.title}.`}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDelete}
      />

      <CardFooter className="flex gap-3">
        <Button className="flex-1" variant="outline" asChild>
          <Link href={`/school-admin/cbt/exams/${exam.id}`}>
            <Eye className="mr-2 h-4 w-4" />
            View
          </Link>
        </Button>

        <Button
          className="flex-1"
          disabled={exam.is_published}
          onClick={() =>
            router.push(`/school-admin/cbt/exams/${exam.id}/questions`)
          }
        >
          <CheckCircle2 className="mr-2 h-4 w-4" />
          Questions
        </Button>
      </CardFooter>
    </Card>
  );
}
