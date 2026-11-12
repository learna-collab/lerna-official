/* eslint-disable @typescript-eslint/no-explicit-any */

import { api } from "@/lib/api";

export interface LessonALFResponse {
  independent_reading?: string | null;
  mini_lesson?: string | null;
  case_study?: string | null;
  project_based_learning?: string | null;
  evaluation?: string | null;
}

export interface LessonResponse {
  id: string;
  week_number: number;
  lesson_day: string;
  class_name: string;
  subject_name: string;
  title: string;
  topic: string;
  objectives?: string | null;
  teacher_notes?: string | null;
  file_url?: string | null;
  is_published: boolean;
  created_at?: string;
  alf?: LessonALFResponse | null;
}

export interface UploadLessonPayload {
  class_template_id: string;
  subject_template_id: string;
  session_id: string;
  term_id: string;
  week_number: number;
  lesson_day?: string;
  file: File;
}

export interface Option {
  id: string;
  name: string;
}

/* =========================================================
   AI LEARNING CONTENT TYPES
========================================================= */

export type LearningContentStatus =
  | "GENERATED"
  | "REVIEWED"
  | "PUBLISHED"
  | "FAILED";

export type SourceCoverage = "COMPLETE" | "PARTIAL" | "INSUFFICIENT";

export interface LearningSection {
  heading: string;
  explanation: string;
  key_points: string[];
}

export interface SolvedExample {
  question: string;
  steps: string[];
  answer: string;
  explanation: string;
}

export interface PracticeQuestion {
  question_id: string;
  question: string;
  question_type: "multiple_choice" | "short_answer" | "true_false";
  options: string[];
  correct_answer: string;
  explanation: string;
  hint?: string | null;
  marks: number;
}

export interface LearningActivity {
  title: string;
  activity_type:
    | "reflection"
    | "matching"
    | "fill_in_the_blank"
    | "practical"
    | "discussion";
  instructions: string;
  expected_outcome: string;
}

export interface GlossaryItem {
  term: string;
  meaning: string;
}

export interface LessonLearningDocument {
  title: string;
  introduction: string;
  learning_objectives: string[];
  sections: LearningSection[];
  solved_examples: SolvedExample[];
  practice_questions: PracticeQuestion[];
  activities: LearningActivity[];
  glossary: GlossaryItem[];
  summary: string;
  source_coverage: SourceCoverage;
  generation_warnings: string[];
}

export interface LessonLearningContentResponse {
  id: string;
  lesson_id: string;
  school_id: string | null;
  version: number;
  status: LearningContentStatus;
  content: LessonLearningDocument;
  generation_notes: string | null;
  review_notes: string | null;
  generated_by: string;
  reviewed_by: string | null;
  published_by: string | null;
  published_at: string | null;
}

export const SuperAdminLessonService = {
  /* =========================================================
     EXISTING LESSON METHODS
  ========================================================= */

  async uploadLesson(payload: UploadLessonPayload): Promise<LessonResponse> {
    const formData = new FormData();

    formData.append("class_template_id", payload.class_template_id);
    formData.append("subject_template_id", payload.subject_template_id);
    formData.append("session_id", payload.session_id);
    formData.append("term_id", payload.term_id);
    formData.append("week_number", String(payload.week_number));

    if (payload.lesson_day) {
      formData.append("lesson_day", payload.lesson_day);
    }

    formData.append("file", payload.file);

    const { data } = await api.post("/super-admin/lessons/upload", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return data;
  },

  async getLesson(lessonId: string): Promise<LessonResponse> {
    const { data } = await api.get(`/super-admin/lessons/${lessonId}`);

    return data;
  },

  async publishLesson(
    lessonId: string,
    value: boolean,
  ): Promise<LessonResponse> {
    const { data } = await api.patch(
      `/super-admin/lessons/${lessonId}/publish`,
      { value },
    );

    return data;
  },

  async deleteLesson(lessonId: string): Promise<{ message: string }> {
    const { data } = await api.delete(`/super-admin/lessons/${lessonId}`);

    return data;
  },

  async getLessons(params: {
    classTemplateId: string;
    subjectTemplateId?: string;
    sessionId: string;
    termId: string;
    weekNumber?: number;
  }): Promise<LessonResponse[]> {
    const { data } = await api.get("/super-admin/lessons", {
      params: {
        class_template_id: params.classTemplateId,
        subject_template_id: params.subjectTemplateId,
        session_id: params.sessionId,
        term_id: params.termId,
        week_number: params.weekNumber,
      },
    });

    return data;
  },

  async getClasses(): Promise<Option[]> {
    const { data } = await api.get("/super-admin/lessons/classes");

    return data;
  },

  async getClassSubjects(classTemplateId: string): Promise<Option[]> {
    const { data } = await api.get(
      `/super-admin/lessons/classes/${classTemplateId}/subjects`,
    );

    return data;
  },

  async getSessions(): Promise<Option[]> {
    const { data } = await api.get("/super-admin/lessons/sessions");

    return data;
  },

  async getTerms(): Promise<Option[]> {
    const { data } = await api.get("/super-admin/lessons/terms");

    return data;
  },

  /* =========================================================
     AI LEARNING CONTENT METHODS
  ========================================================= */

  async generateLearningContent(
    lessonId: string,
  ): Promise<LessonLearningContentResponse> {
    const { data } = await api.post(
      `/super-admin/lessons/${lessonId}/learning-content/generate`,
    );

    return data;
  },

  async getLessonLearningVersions(
    lessonId: string,
  ): Promise<LessonLearningContentResponse[]> {
    const { data } = await api.get(
      `/super-admin/lessons/${lessonId}/learning-content`,
    );

    return data;
  },

  async getLearningContent(
    contentId: string,
  ): Promise<LessonLearningContentResponse> {
    const { data } = await api.get(
      `/super-admin/lessons/learning-content/${contentId}`,
    );

    return data;
  },

  async reviewLearningContent(
    contentId: string,
    content: LessonLearningDocument,
    reviewNotes?: string,
  ): Promise<LessonLearningContentResponse> {
    const { data } = await api.patch(
      `/super-admin/lessons/learning-content/${contentId}/review`,
      content,
      {
        params: reviewNotes ? { review_notes: reviewNotes } : undefined,
      },
    );

    return data;
  },

  async publishLearningContent(
    contentId: string,
  ): Promise<LessonLearningContentResponse> {
    const { data } = await api.post(
      `/super-admin/lessons/learning-content/${contentId}/publish`,
    );

    return data;
  },
};
