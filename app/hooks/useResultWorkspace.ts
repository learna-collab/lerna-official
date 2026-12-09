/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import {
  teacherService,
  StudentResultInput,
  ClassResultResponse,
  ResultScoreSettings,
} from "@/app/services/teacher.service";

export interface Student {
  id: string;
  first_name: string;
  last_name: string;
  admission_number: string;
}

export interface Subject {
  id: string;
  name: string;
}

export interface ScoreRecord {
  record_id?: string;

  ca_score: number | string;

  exam_score: number | string;

  teacher_comment: string;

  grade?: string;

  remark?: string;

  total_score?: number;

  is_entered?: boolean;
  ca_entered?: boolean;
  exam_entered?: boolean;
}

export type ScoreState = Record<string, Record<string, ScoreRecord>>;

export type WorkspaceMode = "create" | "edit" | "view";

interface Props {
  classId: string;
}

/**
 * Subject payloads have existed in more than one API shape across older
 * result batches. Normalize them once and never let an empty historical
 * subject_name overwrite a valid class-curriculum name.
 */
function normalizeSubject(value: any): Subject | null {
  if (!value || typeof value !== "object") return null;

  const id = String(value.id ?? value.subject_id ?? value.subject?.id ?? "").trim();
  if (!id) return null;

  const candidates = [
    value.name,
    value.subject_name,
    value.title,
    value.label,
    value.subject?.name,
    value.subject?.subject_name,
    value.subject?.title,
    value.subject?.label,
  ];
  const name = candidates.find(
    (candidate) => typeof candidate === "string" && candidate.trim().length > 0,
  );

  return {
    id,
    name: typeof name === "string" ? name.trim() : "",
  };
}

function normalizedSubjectName(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

function mergeSubject(
  map: Map<string, Subject>,
  rawSubject: any,
): Subject | null {
  const incoming = normalizeSubject(rawSubject);
  if (!incoming) return null;

  const existingById = map.get(incoming.id);
  if (existingById) {
    // Prefer a real name over blank/null names from old result records.
    const updated = {
      id: incoming.id,
      name: incoming.name || existingById.name || "",
    };
    map.set(incoming.id, updated);
    return updated;
  }

  const normalizedName = normalizedSubjectName(incoming.name);
  if (normalizedName) {
    // Historical records may reference a legacy subject ID for a subject
    // that is still configured under a different ID. Map it to that current
    // subject rather than creating a duplicate assessment column.
    const sameName = Array.from(map.values()).find(
      (subject) => normalizedSubjectName(subject.name) === normalizedName,
    );
    if (sameName) return sameName;
  }

  map.set(incoming.id, incoming);
  return incoming;
}

/**
 * Resolve a historical result record to an already-configured class subject.
 * Unlike mergeSubject, this never inserts a subject. Academic Setup owns the
 * current subject list; a stale record must not add a new column to the grid.
 */
function findConfiguredSubject(
  map: Map<string, Subject>,
  rawSubject: any,
): Subject | null {
  const incoming = normalizeSubject(rawSubject);
  if (!incoming) return null;

  const byId = map.get(incoming.id);
  if (byId) return byId;

  const normalizedName = normalizedSubjectName(incoming.name);
  if (!normalizedName) return null;

  return (
    Array.from(map.values()).find(
      (subject) => normalizedSubjectName(subject.name) === normalizedName,
    ) ?? null
  );
}

function sortSubjects(items: Subject[]): Subject[] {
  return [...items].sort((a, b) =>
    (a.name || "").localeCompare(b.name || "", undefined, { sensitivity: "base" }),
  );
}

export function useResultWorkspace({ classId }: Props) {
  const [loading, setLoading] = useState(true);

  const [savingDraft, setSavingDraft] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  const [mode, setMode] = useState<WorkspaceMode>("create");

  const [batchId, setBatchId] = useState<string>();

  const [status, setStatus] = useState<string>();

  const [students, setStudents] = useState<Student[]>([]);

  const [subjects, setSubjects] = useState<Subject[]>([]);

  const [records, setRecords] = useState<ScoreState>({});
  const [scoreSettings, setScoreSettings] = useState<ResultScoreSettings>({
    result_score_ratio: "60:40",
    ca_max_score: 40,
    exam_max_score: 60,
  });
  const [activeSubjectIndex, setActiveSubjectIndex] = useState(0);

  const progressBySubject = useMemo(() => {
    const result: Record<string, number> = {};

    subjects.forEach((subject) => {
      let completed = 0;

      students.forEach((student) => {
        const record = records[student.id]?.[subject.id];

        if (record?.is_entered === true) {
          completed++;
        }
      });

      result[subject.id] =
        students.length === 0
          ? 0
          : Math.round((completed / students.length) * 100);
    });

    return result;
  }, [students, subjects, records]);

  // =====================================
  // BUILD EMPTY GRID
  // =====================================

  function createEmptyGrid(
    students: Student[],
    subjects: Subject[],
  ): ScoreState {
    const grid: ScoreState = {};

    students.forEach((student) => {
      grid[student.id] = {};

      subjects.forEach((subject) => {
        grid[student.id][subject.id] = {
          ca_score: "",
          exam_score: "",
          teacher_comment: "",
          is_entered: false,
          ca_entered: false,
          exam_entered: false,
        };
      });
    });

    return grid;
  }

  // =====================================
  // LOAD CREATE MODE
  // =====================================

  const loadCreate = useCallback(async () => {
    const [studentRes, subjectRes, currentScoreSettings] = await Promise.all([
      teacherService.getStudents(classId),
      teacherService.getSubjects(classId),
      teacherService.getResultScoreSettings(),
    ]);
    setScoreSettings(currentScoreSettings);

    const students = studentRes ?? [];

    const subjectMap = new Map<string, Subject>();
    (subjectRes ?? []).forEach((subject: any) => mergeSubject(subjectMap, subject));
    const subjects = sortSubjects(Array.from(subjectMap.values()));

    setStudents(students);

    setSubjects(subjects);

    setRecords(createEmptyGrid(students, subjects));

    setMode("create");
  }, [classId]);

  // =====================================
  // LOAD EDIT MODE
  // =====================================

  const loadEditable = useCallback(async () => {
    const [batch, assignedSubjects, currentStudents, currentScoreSettings] = await Promise.all([
      teacherService.getEditableResults(classId),
      teacherService.getSubjects(classId),
      teacherService.getStudents(classId),
      teacherService.getResultScoreSettings(),
    ]);
    const effectiveRatio = batch.score_ratio ?? currentScoreSettings.result_score_ratio ?? "60:40";
    const [examMaxScore, caMaxScore] = effectiveRatio.split(":").map(Number);
    setScoreSettings({
      result_score_ratio: effectiveRatio as ResultScoreSettings["result_score_ratio"],
      ca_max_score: caMaxScore || 40,
      exam_max_score: examMaxScore || 60,
    });

    const subjectMap = new Map<string, Subject>();
    (assignedSubjects ?? []).forEach((subject: any) => mergeSubject(subjectMap, subject));

    const grid: ScoreState = {};
    // The current roster is authoritative for the number of students shown.
    // Saved batches can contain students who have since left the class; keep
    // their historical records in the database, but do not show them as
    // currently enrolled in this result workspace.
    const savedStudents = new Map(
      batch.students.map((student) => [student.student_id, student]),
    );
    const studentList: Student[] = (currentStudents ?? []).map((student) => ({
      id: student.id,
      first_name: student.first_name,
      last_name: student.last_name,
      admission_number: student.admission_number ?? "",
    }));

    studentList.forEach((student) => {
      const savedStudent = savedStudents.get(student.id);
      grid[student.id] = {};

      subjectMap.forEach((subject) => {
        grid[student.id][subject.id] = {
          ca_score: "",
          exam_score: "",
          teacher_comment: "",
          is_entered: false,
          ca_entered: false,
          exam_entered: false,
        };
      });

      const savedRecords = [...(savedStudent?.subjects ?? [])].sort((a, b) => {
        // Apply legacy duplicate IDs first and the canonical class subject last.
        const aIsCanonical = subjectMap.has(a.subject_id);
        const bIsCanonical = subjectMap.has(b.subject_id);
        return Number(aIsCanonical) - Number(bIsCanonical);
      });

      savedRecords.forEach((record) => {
        const targetSubject = findConfiguredSubject(subjectMap, {
          subject_id: record.subject_id,
          subject_name: record.subject_name,
        });
        if (!targetSubject) return;

        const current = grid[student.id][targetSubject.id] ?? {
          ca_score: "" as const,
          exam_score: "" as const,
          teacher_comment: "",
          is_entered: false,
          ca_entered: false,
          exam_entered: false,
        };
        const caEntered = record.ca_entered ?? (record.ca_score !== 0);
        const examEntered = record.exam_entered ?? (record.exam_score !== 0);
        const isCanonicalRecord = targetSubject.id === record.subject_id;
        const useCa = caEntered && (isCanonicalRecord || !current.ca_entered);
        const useExam = examEntered && (isCanonicalRecord || !current.exam_entered);

        grid[student.id][targetSubject.id] = {
          record_id: isCanonicalRecord || !current.record_id
            ? record.record_id
            : current.record_id,
          ca_score: useCa ? record.ca_score : current.ca_score,
          exam_score: useExam ? record.exam_score : current.exam_score,
          teacher_comment: isCanonicalRecord && record.teacher_comment
            ? record.teacher_comment
            : current.teacher_comment || record.teacher_comment || "",
          total_score: isCanonicalRecord || current.total_score === undefined
            ? record.total_score
            : current.total_score,
          ca_entered: current.ca_entered === true || caEntered,
          exam_entered: current.exam_entered === true || examEntered,
          is_entered: (current.ca_entered === true || caEntered) &&
            (current.exam_entered === true || examEntered),
        };
      });
    });

    const sortedSubjects = sortSubjects(Array.from(subjectMap.values()));

    studentList.forEach((student) => {
      sortedSubjects.forEach((subject) => {
        grid[student.id][subject.id] ??= {
          ca_score: "",
          exam_score: "",
          teacher_comment: "",
          is_entered: false,
          ca_entered: false,
          exam_entered: false,
        };
      });
    });

    setStudents(studentList);
    setSubjects(sortedSubjects);
    setRecords(grid);
    setBatchId(batch.batch_id);
    setStatus(batch.status);
    setMode("edit");
  }, [classId]);

  // =====================================
  // LOAD VIEW MODE
  // =====================================

  const loadView = useCallback(async (batchId: string) => {
    // A result batch only contains subjects for which score records were
    // saved. Fetch the class curriculum as well so subjects with no entered
    // scores are still visible to the teacher in the assessment grid.
    const [batch, classSubjects, currentStudents, currentScoreSettings] = await Promise.all([
      teacherService.viewBatch(batchId),
      teacherService.getSubjects(classId),
      teacherService.getStudents(classId),
      teacherService.getResultScoreSettings(),
    ]);

    const effectiveRatio = batch.score_ratio ?? currentScoreSettings.result_score_ratio ?? "60:40";
    const [examMaxScore, caMaxScore] = effectiveRatio.split(":").map(Number);
    setScoreSettings({
      result_score_ratio: effectiveRatio as ResultScoreSettings["result_score_ratio"],
      ca_max_score: caMaxScore || 40,
      exam_max_score: examMaxScore || 60,
    });

    const result: ClassResultResponse = batch;
    const grid: ScoreState = {};

    const subjectMap = new Map<string, Subject>();
    (classSubjects ?? []).forEach((subject: any) => mergeSubject(subjectMap, subject));
    // The class curriculum is authoritative. Do not append historical batch
    // subjects here: old/orphan result rows are mapped below only when they
    // match a currently configured subject by ID or normalized name.

    const subjectList = sortSubjects(Array.from(subjectMap.values()));

    const savedStudents = new Map(
      result.students.map((student) => [student.student_id, student]),
    );
    const studentList: Student[] = (currentStudents ?? []).map((student) => ({
      id: student.id,
      first_name: student.first_name,
      last_name: student.last_name,
      admission_number: student.admission_number ?? "",
    }));

    studentList.forEach((student) => {
      const savedStudent = savedStudents.get(student.id);
      grid[student.id] = {};

      // Initialise every class subject, then overlay saved scores for this
      // currently enrolled student, if a saved record exists.
      subjectList.forEach((subject) => {
        grid[student.id][subject.id] = {
          ca_score: "",
          exam_score: "",
          teacher_comment: "",
          is_entered: false,
          ca_entered: false,
          exam_entered: false,
        };
      });

      const savedRecords = [...(savedStudent?.subjects ?? [])].sort((a, b) => {
        const aIsCanonical = subjectMap.has(a.subject_id);
        const bIsCanonical = subjectMap.has(b.subject_id);
        return Number(aIsCanonical) - Number(bIsCanonical);
      });

      savedRecords.forEach((record) => {
        const targetSubject = findConfiguredSubject(subjectMap, {
          subject_id: record.subject_id,
          subject_name: record.subject_name,
        });
        if (!targetSubject) return;

        const current = grid[student.id][targetSubject.id] ?? {
          ca_score: "" as const,
          exam_score: "" as const,
          teacher_comment: "",
          is_entered: false,
          ca_entered: false,
          exam_entered: false,
        };
        const caEntered = record.ca_entered ?? (record.ca_score !== 0);
        const examEntered = record.exam_entered ?? (record.exam_score !== 0);
        const isCanonicalRecord = targetSubject.id === record.subject_id;
        const useCa = caEntered && (isCanonicalRecord || !current.ca_entered);
        const useExam = examEntered && (isCanonicalRecord || !current.exam_entered);

        grid[student.id][targetSubject.id] = {
          record_id: isCanonicalRecord || !current.record_id
            ? record.record_id
            : current.record_id,
          ca_score: useCa ? record.ca_score : current.ca_score,
          exam_score: useExam ? record.exam_score : current.exam_score,
          teacher_comment: isCanonicalRecord && record.teacher_comment
            ? record.teacher_comment
            : current.teacher_comment || record.teacher_comment || "",
          grade: isCanonicalRecord || current.grade === undefined
            ? record.grade
            : current.grade,
          remark: isCanonicalRecord || current.remark === undefined
            ? record.remark
            : current.remark,
          total_score: isCanonicalRecord || current.total_score === undefined
            ? record.total_score
            : current.total_score,
          ca_entered: current.ca_entered === true || caEntered,
          exam_entered: current.exam_entered === true || examEntered,
          is_entered: (current.ca_entered === true || caEntered) &&
            (current.exam_entered === true || examEntered),
        };
      });
    });

    setStudents(studentList);
    setSubjects(subjectList);
    setRecords(grid);
    setBatchId(result.batch_id);
    setStatus(result.status);
    setMode("view");
  }, [classId]);

  // =====================================
  // INITIAL LOAD
  // =====================================

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const result = await teacherService.getResultStatus({
        classId,
      });

      if (!result.exists) {
        await loadCreate();
      } else if (result.status === "DRAFT" || result.status === "REJECTED") {
        await loadEditable();
      } else {
        await loadView(result.batch_id!);
      }
    } catch (err: any) {
      toast.error(
        err?.response?.data?.detail ?? "Unable to load result workspace.",
      );
    } finally {
      setLoading(false);
    }
  }, [classId, loadCreate, loadEditable, loadView]);

  useEffect(() => {
    if (classId) {
      void Promise.resolve().then(() => load());
    }
  }, [classId, load]);

  // =====================================
  // UPDATE CELL
  // =====================================

  function updateCell(
    studentId: string,
    subjectId: string,
    field: "ca_score" | "exam_score" | "teacher_comment",
    value: string,
  ) {
    if (mode === "view") return;

    setRecords((prev) => ({
      ...prev,

      [studentId]: {
        ...prev[studentId],

        [subjectId]: (() => {
          const current = prev[studentId]?.[subjectId] ?? {
            ca_score: "" as const,
            exam_score: "" as const,
            teacher_comment: "",
            is_entered: false,
            ca_entered: false,
            exam_entered: false,
          };
          // Keep the raw numeric text while typing. Converting "12." to 12
          // here would erase the decimal point before the teacher can finish
          // entering a value such as 12.5.
          const parsedValue: number | string = value === "" ? "" : value;
          const nextCaScore =
            field === "ca_score" ? parsedValue : current.ca_score;
          const nextExamScore =
            field === "exam_score" ? parsedValue : current.exam_score;
          const nextComment =
            field === "teacher_comment" ? value : current.teacher_comment;
          const caEntered =
            nextCaScore !== "" && Number.isFinite(Number(nextCaScore));
          const examEntered =
            nextExamScore !== "" && Number.isFinite(Number(nextExamScore));
          const hasBothScores = caEntered && examEntered;
          return {
            ...current,
            ca_score: nextCaScore,
            exam_score: nextExamScore,
            teacher_comment: nextComment,
            ca_entered: caEntered,
            exam_entered: examEntered,
            is_entered: hasBothScores,
          };
        })(),
      },
    }));
  }

  // =====================================
  // PROGRESS
  // =====================================

  const expected = students.length * subjects.length;

  const entered = useMemo(() => {
    let total = 0;

    Object.values(records).forEach((student) => {
      Object.values(student).forEach((record) => {
        if (record.is_entered === true) {
          total++;
        }
      });
    });

    return total;
  }, [records]);

  const progress = expected ? Math.round((entered / expected) * 100) : 0;

  // =====================================
  // PAYLOAD
  // =====================================

  const payload = useMemo<StudentResultInput[]>(() => {
    return students.map((student) => ({
      student_id: student.id,

      scores: subjects.map((subject) => {
        const score = records[student.id]?.[subject.id];

        return {
          subject_id: subject.id,

          ca_score: score?.ca_score === "" || score?.ca_score === undefined
            ? 0
            : Number(score.ca_score),

          exam_score: score?.exam_score === "" || score?.exam_score === undefined
            ? 0
            : Number(score.exam_score),

          teacher_comment: score?.teacher_comment ?? "",
          ca_entered: score?.ca_entered === true,
          exam_entered: score?.exam_entered === true,
          is_entered: score?.is_entered === true,
        };
      }),
    }));
  }, [students, subjects, records]);

  // =====================================
  // ACTIONS
  // =====================================

  async function saveDraft() {
    try {
      setSavingDraft(true);

      const saved = await teacherService.saveDraft({
        class_id: classId,
        students: payload,
      });

      // Keep the server-issued batch ID so subsequent saves use the exact
      // batch update endpoint instead of creating/re-resolving a batch.
      setBatchId(saved.batch_id);
      setStatus(saved.status);
      setMode("edit");

      // Refresh the editable workspace from the committed batch so the UI
      // reflects what the server actually stored.
      try {
        await loadEditable();
      } catch {
        // The save has already succeeded; retain the local values and batch ID.
      }

      toast.success("Draft saved.");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail ?? "Unable to save draft.");
    } finally {
      setSavingDraft(false);
    }
  }

  async function updateDraft() {
    if (!batchId) return;

    try {
      setSavingDraft(true);

      const updated = await teacherService.updateBatch(batchId, {
        class_id: classId,
        students: payload,
      });

      setBatchId(updated.batch_id);
      setStatus(updated.status);
      setMode("edit");

      // Read back the committed batch to avoid leaving stale values in the
      // teacher grid after a successful update.
      try {
        await loadEditable();
      } catch {
        // Preserve the just-saved local state if refresh is temporarily unavailable.
      }

      toast.success("Draft updated.");
    } catch (err: any) {
      toast.error(err?.response?.data?.detail ?? "Unable to update draft.");
    } finally {
      setSavingDraft(false);
    }
  }

  async function submit() {
    if (expected === 0 || entered < expected) {
      toast.error(
        expected === 0
          ? "There are no student subject records to submit."
          : `Complete all assessment records before submitting (${entered}/${expected} completed).`,
      );
      return;
    }

    try {
      setSubmitting(true);

      if (mode === "edit" && status === "REJECTED") {
        // Rejected results must stay REJECTED while their latest scores are
        // saved; the resubmit endpoint then records the proper resubmission.
        await teacherService.updateBatch(batchId!, {
          class_id: classId,
          students: payload,
        });
        await teacherService.resubmitResults(batchId!);
      } else {
        // This covers a new result batch and a saved DRAFT. The backend
        // upserts the current class/session/term batch and changes it to SUBMITTED.
        await teacherService.submitResults({
          class_id: classId,
          students: payload,
        });
      }

      toast.success("Results submitted.");

      await load();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail ?? "Unable to submit results.");
    } finally {
      setSubmitting(false);
    }
  }

  // =====================================
  // RETURN
  // =====================================

  return {
    loading,

    mode,

    status,

    batchId,

    students,

    subjects,

    records,

    progress,

    entered,

    expected,

    scoreRatio: scoreSettings.result_score_ratio,
    caMaxScore: scoreSettings.ca_max_score,
    examMaxScore: scoreSettings.exam_max_score,

    savingDraft,

    submitting,

    updateCell,

    saveDraft,

    updateDraft,

    submit,

    reload: load,
    activeSubjectIndex,
    setActiveSubjectIndex,
    progressBySubject,
    activeSubject: subjects[activeSubjectIndex],
  };
}
