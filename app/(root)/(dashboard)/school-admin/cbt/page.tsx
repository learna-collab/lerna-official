"use client";

import { useEffect, useMemo, useState } from "react";

import Link from "next/link";

import { toast } from "sonner";

import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Eye,
  FilePlus2,
  GraduationCap,
  LayoutDashboard,
} from "lucide-react";

import { CBTService } from "@/app/services/cbt.service";

import { Exam } from "@/app/types/cbt";

import { Badge } from "@/components/ui/badge";

import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { useRouter } from "next/navigation";

export default function CBTDashboardPage() {
  const [loading, setLoading] = useState(true);

  const [exams, setExams] = useState<Exam[]>([]);
  const router = useRouter();

  async function loadExams() {
    try {
      setLoading(true);

      const response = await CBTService.getSchoolExams();

      setExams(response.data?.exams ?? []);
    } catch (error) {
      console.error(error);

      toast.error("Failed to load examinations.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => loadExams());
  }, []);

  const stats = useMemo(() => {
    const published = exams.filter((exam) => exam.is_published).length;

    const drafts = exams.length - published;

    const totalDuration = exams.reduce(
      (sum, exam) => sum + exam.duration_minutes,
      0,
    );

    const averageDuration =
      exams.length > 0 ? Math.round(totalDuration / exams.length) : 0;

    return {
      total: exams.length,
      published,
      drafts,
      averageDuration,
    };
  }, [exams]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-5 py-8">
      {/* ------------------------------------------------ */}

      {/* HERO */}

      {/* ------------------------------------------------ */}

      <Card className="border-0 bg-gradient-to-r from-primary/10 via-background to-primary/5 shadow-sm">
        <CardContent className="flex flex-col gap-8 p-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-5">
            <Badge className="w-fit">
              <LayoutDashboard className="mr-2 h-3.5 w-3.5" />
              Computer-Based Testing
            </Badge>

            <div className="space-y-2">
              <h1 className="text-4xl font-bold tracking-tight">
                Examination Dashboard
              </h1>

              <p className="max-w-2xl text-muted-foreground">
                Create examinations, organize questions, publish assessments and
                monitor student performance from one place.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/school-admin/cbt/exams/create">
                  <FilePlus2 className="mr-2 h-4 w-4" />
                  Create Examination
                </Link>
              </Button>

              <Button variant="outline" asChild>
                <Link href="/school-admin/cbt/exams">
                  Manage Exams
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>

          <div className="grid w-full max-w-md grid-cols-2 gap-4">
            <Card>
              <CardContent className="space-y-2 p-5">
                <BookOpen className="h-8 w-8 text-primary" />

                <p className="text-sm text-muted-foreground">Total Exams</p>

                <h2 className="text-3xl font-bold">{stats.total}</h2>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-2 p-5">
                <CheckCircle2 className="h-8 w-8 text-green-600" />

                <p className="text-sm text-muted-foreground">Published</p>

                <h2 className="text-3xl font-bold">{stats.published}</h2>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-2 p-5">
                <Clock3 className="h-8 w-8 text-amber-500" />

                <p className="text-sm text-muted-foreground">Draft Exams</p>

                <h2 className="text-3xl font-bold">{stats.drafts}</h2>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-2 p-5">
                <GraduationCap className="h-8 w-8 text-indigo-600" />

                <p className="text-sm text-muted-foreground">Avg Duration</p>

                <h2 className="text-3xl font-bold">
                  {stats.averageDuration}
                  <span className="ml-1 text-base font-medium">mins</span>
                </h2>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>

      {/* ====================================================== */}
      {/* RECENT EXAMINATIONS */}
      {/* ====================================================== */}

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold">Recent Examinations</h2>

            <p className="text-sm text-muted-foreground">
              Recently created CBT examinations.
            </p>
          </div>

          <Button variant="outline" asChild>
            <Link href="/school-admin/cbt/exams">
              View All
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {[...Array(6)].map((_, index) => (
              <Card key={index} className="h-[210px] animate-pulse">
                <CardContent className="p-6">
                  <div className="h-5 w-40 rounded bg-muted" />

                  <div className="mt-4 h-4 w-full rounded bg-muted" />

                  <div className="mt-2 h-4 w-3/4 rounded bg-muted" />

                  <div className="mt-10 h-4 w-1/2 rounded bg-muted" />

                  <div className="mt-8 h-10 rounded bg-muted" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : exams.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-20">
              <BookOpen className="mb-5 h-14 w-14 text-muted-foreground/40" />

              <h3 className="text-xl font-semibold">No examinations yet</h3>

              <p className="mt-2 max-w-md text-center text-muted-foreground">
                Create your first CBT examination to begin assessing students
                online.
              </p>

              <Button className="mt-8" asChild>
                <Link href="/school-admin/cbt/exams/create">
                  <FilePlus2 className="mr-2 h-4 w-4" />
                  Create Examination
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {exams.slice(0, 6).map((exam) => (
              <Card
                key={exam.id}
                className="group flex h-full flex-col border transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl"
              >
                <CardHeader className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-2">
                      <CardTitle className="line-clamp-2 text-lg">
                        {exam.title}
                      </CardTitle>

                      <CardDescription className="line-clamp-2">
                        {exam.instructions || "No instructions provided."}
                      </CardDescription>
                    </div>

                    <DropdownMenu>
                      {/* Keep your existing DropdownMenu content here unchanged */}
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
                    <Badge
                      variant={exam.is_published ? "default" : "secondary"}
                    >
                      {exam.is_published ? "Published" : "Draft"}
                    </Badge>

                    <Badge variant="outline">
                      {exam.total_marks} Raw Marks
                    </Badge>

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
                      router.push(
                        `/school-admin/cbt/exams/${exam.id}/questions`,
                      )
                    }
                  >
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Questions
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
