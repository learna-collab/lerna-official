/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { ArrowLeft, Loader2, Save } from "lucide-react";

import { CBTService } from "@/app/services/cbt.service";
import { SchoolAdminService } from "@/app/services/school-admin.service";
import { SchoolSettingService } from "@/app/services/school-setting.service";

import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { Separator } from "@/components/ui/separator";

const formSchema = z.object({
  class_id: z.string().min(1),

  subject_id: z.string().min(1),

  title: z.string().min(3),

  instructions: z.string().optional(),

  duration_minutes: z.number().min(1),

  total_marks: z.number().min(1),

  assessment_type: z.enum(["CA", "EXAM"]),

  assessment_number: z.number().nullable(),

  assessment_label: z.string().min(1),

  contribution_marks: z.number().min(1),

  max_attempts: z.number().min(1),
});

type FormValues = z.infer<typeof formSchema>;

export default function CreateExamPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [loadingAllocation, setLoadingAllocation] = useState(true);

  const [classes, setClasses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [scoreRatio, setScoreRatio] = useState<"60:40" | "50:50" | "70:30">("60:40");
  const [caMaxScore, setCaMaxScore] = useState(40);
  const [examMaxScore, setExamMaxScore] = useState(60);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),

    defaultValues: {
      class_id: "",
      subject_id: "",
      title: "",
      instructions: "",

      duration_minutes: 60,

      total_marks: 20,

      assessment_type: "CA",
      assessment_number: 1,
      assessment_label: "CA1",

      contribution_marks: 20,

      max_attempts: 1,
    },
  });

  const selectedClassId = form.watch("class_id");
  const assessmentType = form.watch("assessment_type");
  const assessmentNumber = form.watch("assessment_number");
  const caAssessmentMaxScore = caMaxScore / 2;
  const currentContributionMarks = assessmentType === "CA" ? caAssessmentMaxScore : examMaxScore;

  // --------------------------------------------------
  // Automatically maintain assessment marks
  // --------------------------------------------------

  useEffect(() => {
    if (assessmentType === "CA") {
      const number = assessmentNumber ?? 1;
      form.setValue("assessment_label", `CA${number}`);
    } else {
      form.setValue("assessment_number", null);
      form.setValue("assessment_label", "Main Examination");
    }
    form.setValue("contribution_marks", currentContributionMarks);
    form.setValue("total_marks", currentContributionMarks);
  }, [assessmentType, assessmentNumber, currentContributionMarks, form]);

  useEffect(() => {
    let cancelled = false;
    async function loadAllocation() {
      setLoadingAllocation(true);
      try {
        const allocation = await SchoolSettingService.getResultScoreSettings(selectedClassId || undefined);
        if (cancelled) return;
        setScoreRatio(allocation.result_score_ratio ?? "60:40");
        setCaMaxScore(allocation.ca_max_score ?? 40);
        setExamMaxScore(allocation.exam_max_score ?? 60);
      } catch {
        if (!cancelled) {
          toast.error("Unable to load the class result score allocation. The existing 60:40 default will be used.");
          setScoreRatio("60:40");
          setCaMaxScore(40);
          setExamMaxScore(60);
        }
      } finally {
        if (!cancelled) setLoadingAllocation(false);
      }
    }
    void loadAllocation();
    return () => { cancelled = true; };
  }, [selectedClassId]);

  // --------------------------------------------------
  // Load classes
  // --------------------------------------------------

  useEffect(() => {
    async function loadData() {
      try {
        setLoadingData(true);

        const classesResponse = await SchoolAdminService.getClasses();

        setClasses(
          classesResponse.data ??
            classesResponse.classes ??
            classesResponse ??
            [],
        );
      } catch {
        toast.error("Failed to load classes.");
      } finally {
        setLoadingData(false);
      }
    }

    void loadData();
  }, []);

  // --------------------------------------------------
  // Load subjects based on selected class
  // --------------------------------------------------

  useEffect(() => {
    async function loadSubjects() {
      if (!selectedClassId) {
        setSubjects([]);
        form.setValue("subject_id", "");
        return;
      }

      try {
        const response =
          await SchoolAdminService.getClassSubjects(selectedClassId);

        setSubjects(response.data ?? response.subjects ?? response ?? []);

        form.setValue("subject_id", "");
      } catch {
        toast.error("Failed to load class subjects.");
        setSubjects([]);
      }
    }

    void loadSubjects();
  }, [selectedClassId, form]);

  // --------------------------------------------------
  // Submit examination
  // --------------------------------------------------

  async function onSubmit(values: FormValues) {
    try {
      setLoading(true);

      const isCA = values.assessment_type === "CA";

      const payload = {
        ...values,

        total_marks: currentContributionMarks,

        contribution_marks: currentContributionMarks,

        assessment_number: isCA ? (values.assessment_number ?? 1) : null,

        assessment_label: isCA
          ? `CA${values.assessment_number ?? 1}`
          : "Main Examination",
      };

      const response = await CBTService.createExam(payload);

      if (!response.success) {
        toast.error(response.message);
        return;
      }

      toast.success("Examination created successfully.");

      router.push("/school-admin/cbt/exams");
    } catch (err: any) {
      console.log(err?.response?.data);

      toast.error(
        err?.response?.data?.detail || "Failed to create examination.",
      );
    } finally {
      setLoading(false);
    }
  }

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-8">
      {/* Header */}

      <div className="flex items-start justify-between">
        <div>
          <Button asChild variant="ghost" className="mb-4 px-0">
            <Link href="/school-admin/cbt/exams">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Exams
            </Link>
          </Button>

          <h1 className="text-3xl font-bold tracking-tight">
            Create CBT Examination
          </h1>

          <p className="mt-2 text-muted-foreground">
            Create CA1, CA2 or the Main Examination for a class and subject.
            Each CA contributes {caAssessmentMaxScore} marks and the Main Examination contributes {examMaxScore}
            marks to the term result (Exam:CA {scoreRatio}).
          </p>
        </div>
      </div>

      <Separator />

      {loadingData ? (
        <Card>
          <CardContent className="flex h-72 items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />

              <p className="text-muted-foreground">Loading academic data...</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {/* Examination Information */}

            <Card>
              <CardHeader>
                <CardTitle>Examination Information</CardTitle>

                <CardDescription>
                  Basic details of the examination.
                </CardDescription>
              </CardHeader>

              <CardContent className="grid gap-6 md:grid-cols-2">
                <FormField
                  control={form.control}
                  name="class_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Class</FormLabel>

                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select class" />
                          </SelectTrigger>
                        </FormControl>

                        <SelectContent>
                          {[...classes].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" })).map((item) => (
                            <SelectItem key={item.id} value={item.id}>
                              {item.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="subject_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subject</FormLabel>

                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={!selectedClassId}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue
                              placeholder={
                                selectedClassId
                                  ? "Select subject"
                                  : "Select class first"
                              }
                            />
                          </SelectTrigger>
                        </FormControl>

                        <SelectContent>
                          {subjects.map((item) => (
                            <SelectItem key={item.id} value={item.id}>
                              {item.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel>Examination Title</FormLabel>

                      <FormControl>
                        <Input
                          placeholder="e.g. First Term Mathematics Examination"
                          {...field}
                        />
                      </FormControl>

                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="instructions"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2">
                      <FormLabel>Instructions</FormLabel>

                      <FormControl>
                        <Textarea
                          rows={5}
                          placeholder="Provide examination instructions for students..."
                          {...field}
                        />
                      </FormControl>

                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Examination Settings */}

            <Card>
              <CardHeader>
                <CardTitle>Examination Settings</CardTitle>

                <CardDescription>
                  Choose the assessment slot, contribution and permitted
                  attempts, then set the test duration. Assessment marks are
                  automatically assigned.
                </CardDescription>
              </CardHeader>

              <CardContent className="grid gap-6 md:grid-cols-2">
                {/* Assessment Type */}

                <FormField
                  control={form.control}
                  name="assessment_type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Assessment Type</FormLabel>

                      <Select
                        value={field.value}
                        onValueChange={(value: "CA" | "EXAM") => {
                          field.onChange(value);

                          if (value === "CA") {
                            form.setValue("assessment_number", 1);
                            form.setValue("assessment_label", "CA1");
                            form.setValue("contribution_marks", caAssessmentMaxScore);
                            form.setValue("total_marks", caAssessmentMaxScore);
                          } else {
                            form.setValue("assessment_number", null);
                            form.setValue(
                              "assessment_label",
                              "Main Examination",
                            );
                            form.setValue("contribution_marks", examMaxScore);
                            form.setValue("total_marks", examMaxScore);
                          }
                        }}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>

                        <SelectContent>
                          <SelectItem value="CA">
                            Continuous Assessment
                          </SelectItem>

                          <SelectItem value="EXAM">Main Examination</SelectItem>
                        </SelectContent>
                      </Select>

                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* CA Number */}

                {assessmentType === "CA" ? (
                  <FormField
                    control={form.control}
                    name="assessment_number"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>CA Assessment</FormLabel>

                        <Select
                          value={String(field.value ?? 1)}
                          onValueChange={(value) =>
                            field.onChange(Number(value))
                          }
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>

                          <SelectContent>
                            <SelectItem value="1">CA1</SelectItem>
                            <SelectItem value="2">CA2</SelectItem>
                          </SelectContent>
                        </Select>

                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ) : (
                  <div className="space-y-2">
                    <FormLabel>Assessment</FormLabel>

                    <Input value="Main Examination" disabled />
                  </div>
                )}

                {/* Contribution Marks */}

                <div className="space-y-2">
                  <FormLabel>Contribution to Term Result</FormLabel>

                  <Input
                    value={`${currentContributionMarks} marks`}
                    disabled
                    readOnly
                  />

                  <p className="text-xs text-muted-foreground">
                    {assessmentType === "CA"
                      ? `Each CA contributes ${caAssessmentMaxScore} marks to the ${caMaxScore}-mark continuous assessment component.`
                      : `The Main Examination contributes ${examMaxScore} marks to the 100-mark subject result.`} Allocation: Exam {scoreRatio.split(":")[0]} : CA {scoreRatio.split(":")[1]}.
                  </p>
                </div>

                {/* Total Marks */}

                <div className="space-y-2">
                  <FormLabel>Total Marks</FormLabel>

                  <Input
                    type="number"
                    value={currentContributionMarks}
                    disabled
                    readOnly
                  />

                  <p className="text-xs text-muted-foreground">
                    {assessmentType === "CA"
                      ? `This assessment is automatically graded out of ${caAssessmentMaxScore} marks.`
                      : `This examination is automatically graded out of ${examMaxScore} marks.`}
                  </p>
                </div>

                {/* Maximum Attempts */}

                <FormField
                  control={form.control}
                  name="max_attempts"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Maximum Attempts</FormLabel>

                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          value={field.value}
                          onChange={(event) =>
                            field.onChange(event.target.valueAsNumber || 1)
                          }
                        />
                      </FormControl>

                      <p className="text-xs text-muted-foreground">
                        The highest submitted attempt is used for the term
                        result.
                      </p>

                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Duration */}

                <FormField
                  control={form.control}
                  name="duration_minutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Duration (Minutes)</FormLabel>

                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          placeholder="60"
                          value={field.value}
                          onChange={(event) =>
                            field.onChange(event.target.valueAsNumber)
                          }
                        />
                      </FormControl>

                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            {/* Actions */}

            <div className="flex items-center justify-end gap-3">
              <Button type="button" variant="outline" asChild>
                <Link href="/school-admin/cbt/exams">Cancel</Link>
              </Button>

              <Button type="submit" disabled={loading || loadingAllocation}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Create Examination
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      )}
    </div>
  );
}
