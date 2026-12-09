"use client";

import { useEffect, useState } from "react";

import { StudentService } from "@/app/services/student.service";
import { AcademicSetupService } from "@/app/services/academicSetup.service";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { Badge } from "@/components/ui/badge";
import { Download } from "lucide-react";

type SubjectResult = {
  subject_name: string;
  ca_score: number;
  exam_score: number;
  total_score: number;
  grade: string;
  remark?: string;
  teacher_comment?: string;
};

type ResultResponse = {
  student_name: string;
  class_name: string;
  session_name: string;
  term_name: string;
  result_date?: string | null;
  principal_comment?: string | null;

  total_score: number;
  average_score: number;
  position: number | null;
  show_result_positions?: boolean;
  score_ratio?: "60:40" | "50:50" | "70:30";

  passed_subjects: number;
  failed_subjects: number;

  subjects: SubjectResult[];
};

type StudentResultApiResponse = {
  success: boolean;
  published: boolean;
  message: string;
  data: ResultResponse | null;
};

export default function StudentResultsPage() {
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const [message, setMessage] = useState("");
  const [data, setData] = useState<ResultResponse | null>(null);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [termId, setTermId] = useState<string | null>(null);

  async function load() {
    try {
      setLoading(true);

      // Use existing academic setup service
      const current = await AcademicSetupService.getCurrentAcademicPeriod();

      if (!current?.session_id || !current?.term_id) {
        setSessionId(null);
        setTermId(null);
        setData(null);
        setMessage("No active academic session or term.");
        return;
      }

      setSessionId(current.session_id);
      setTermId(current.term_id);

      const response: StudentResultApiResponse =
        await StudentService.getResults(current.session_id, current.term_id);

      setMessage(response.message);

      if (!response.published) {
        setData(null);
        return;
      }

      setData(response.data);
    } catch (error) {
      console.error("Failed to load results:", error);
      setData(null);
      setMessage("Unable to load results at this time.");
    } finally {
      setLoading(false);
    }
  }

  async function downloadReportCard() {
    if (!sessionId || !termId || !data) return;

    try {
      setDownloading(true);

      await StudentService.downloadReportCard(sessionId, termId);
    } catch (error) {
      console.error(error);
    } finally {
      setDownloading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => load());
  }, []);

  if (loading) {
    return <div className="p-6">Loading results...</div>;
  }

  if (!data) {
    return (
      <div className="p-6">
        <Card>
          <CardHeader>
            <CardTitle>Student Results</CardTitle>
          </CardHeader>

          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <h2 className="text-2xl font-semibold">Result Not Yet Published</h2>

            <p className="mt-3 max-w-md text-muted-foreground">
              {message ||
                "Your result has not been published yet. Please check back later."}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold">{data.student_name}</h1>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full bg-blue-100 px-3 py-1 font-medium text-blue-800">{data.class_name}</span>
            <span className="rounded-full bg-violet-100 px-3 py-1 font-medium text-violet-800">{data.session_name}</span>
            <span className="rounded-full bg-emerald-100 px-3 py-1 font-medium text-emerald-800">{data.term_name}</span>
            {data.result_date && (
              <span className="rounded-full bg-amber-100 px-3 py-1 font-medium text-amber-800">
                Published: {new Date(data.result_date).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })}
              </span>
            )}
          </div>
        </div>

        <Button
          onClick={downloadReportCard}
          disabled={downloading || !sessionId || !termId}
        >
          <Download className="mr-2 h-4 w-4" />

          {downloading ? "Downloading..." : "Download Report Card"}
        </Button>
      </div>

      {/* Summary */}
      <div className={`grid gap-4 ${data.show_result_positions === false ? "md:grid-cols-4" : "md:grid-cols-5"}`}>
        <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-white">
          <CardHeader>
            <CardTitle className="text-blue-800">Average</CardTitle>
          </CardHeader>

          <CardContent className="text-3xl font-bold text-blue-700">
            {data.average_score}
          </CardContent>
        </Card>

        <Card className="border-violet-200 bg-gradient-to-br from-violet-50 to-white">
          <CardHeader>
            <CardTitle className="text-violet-800">Total</CardTitle>
          </CardHeader>

          <CardContent className="text-3xl font-bold text-violet-700">
            {data.total_score}
          </CardContent>
        </Card>

        {data.show_result_positions !== false && (
          <Card className="border-amber-200 bg-gradient-to-br from-amber-50 to-white">
            <CardHeader>
              <CardTitle className="text-amber-800">Position</CardTitle>
            </CardHeader>

            <CardContent className="text-3xl font-bold text-amber-700">
              {data.position ?? "-"}
            </CardContent>
          </Card>
        )}

        <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-white">
          <CardHeader>
            <CardTitle className="text-emerald-800">Passed</CardTitle>
          </CardHeader>

          <CardContent className="text-3xl font-bold text-green-600">
            {data.passed_subjects}
          </CardContent>
        </Card>

        <Card className="border-rose-200 bg-gradient-to-br from-rose-50 to-white">
          <CardHeader>
            <CardTitle className="text-rose-800">Failed</CardTitle>
          </CardHeader>

          <CardContent className="text-3xl font-bold text-red-600">
            {data.failed_subjects}
          </CardContent>
        </Card>
      </div>

      {data.principal_comment && (
        <Card className="border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-blue-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-indigo-900">
              Principal / Head Teacher&apos;s Remark
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap leading-7 text-slate-700">{data.principal_comment}</p>
          </CardContent>
        </Card>
      )}

      {/* Subject Breakdown */}
      <Card className="overflow-hidden border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle>Subject Breakdown</CardTitle>
        </CardHeader>

        <CardContent>
          <Table>
            <TableHeader className="bg-slate-100">
              <TableRow>
                <TableHead>Subject</TableHead>
                <TableHead>CA /{Number((data.score_ratio ?? "60:40").split(":")[1])}</TableHead>
                <TableHead>Exam /{Number((data.score_ratio ?? "60:40").split(":")[0])}</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Grade</TableHead>
                <TableHead>Remark</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {data.subjects.length ? (
                data.subjects.map((subject, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">
                      {subject.subject_name}
                    </TableCell>

                    <TableCell>{subject.ca_score}</TableCell>

                    <TableCell>{subject.exam_score}</TableCell>

                    <TableCell className="font-bold text-blue-700">
                      {subject.total_score}
                    </TableCell>

                    <TableCell>
                      <Badge className={
                        subject.grade === "A" ? "border-emerald-200 bg-emerald-100 text-emerald-800" :
                        subject.grade === "B" ? "border-blue-200 bg-blue-100 text-blue-800" :
                        subject.grade === "C" ? "border-violet-200 bg-violet-100 text-violet-800" :
                        subject.grade === "D" || subject.grade === "E" ? "border-amber-200 bg-amber-100 text-amber-800" :
                        "border-rose-200 bg-rose-100 text-rose-800"
                      }>{subject.grade}</Badge>
                    </TableCell>

                    <TableCell>
                      {subject.remark || subject.teacher_comment || "-"}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center">
                    No subject results available.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
