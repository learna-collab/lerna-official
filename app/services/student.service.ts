import { api } from "@/lib/api";

// =====================================================
// LEARNING CENTRE TYPES
// =====================================================

export type StudentLearningStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";

export type StudentQuestionType =
  | "multiple_choice"
  | "short_answer"
  | "true_false";

export interface StudentLearningProgress {
  status: StudentLearningStatus;
  score: number | null;
  attempts_count: number;
  activity_progress: {
    completed_sections?: string[];
    completed_activities?: string[];
    question_attempts?: Record<
      string,
      {
        attempts: number;
        is_correct: boolean;
        last_answer: string;
      }
    >;
    [key: string]: unknown;
  };
}

export interface StudentLearningLesson {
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
    status: StudentLearningStatus;
    score: number | null;
    attempts_count: number;
  };
}

export interface StudentLearningCentreResponse {
  class_name: string;
  session_id: string;
  term_id: string;
  custom_class: boolean;
  lessons: StudentLearningLesson[];
  message?: string;
}

export interface StudentLearningSection {
  heading: string;
  explanation: string;
  key_points: string[];
}

export interface StudentSolvedExample {
  question: string;
  steps: string[];
  answer: string;
  explanation: string;
}

export interface StudentPracticeQuestion {
  question_id: string;
  question: string;
  question_type: StudentQuestionType;
  options: string[];
  hint: string | null;
  marks: number;
}

export interface StudentLearningActivity {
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

export interface StudentGlossaryItem {
  term: string;
  meaning: string;
}

export interface StudentLearningDocument {
  title: string;
  introduction: string;
  learning_objectives: string[];
  sections: StudentLearningSection[];
  solved_examples: StudentSolvedExample[];
  practice_questions: StudentPracticeQuestion[];
  activities: StudentLearningActivity[];
  glossary: StudentGlossaryItem[];
  summary: string;
  source_coverage: "COMPLETE" | "PARTIAL" | "INSUFFICIENT";
  generation_warnings: string[];
}

export interface StudentLearningContentResponse {
  id: string;
  lesson_id: string;
  version: number;
  status: string;
  lesson: {
    title: string;
    topic: string | null;
    week_number: number;
    file_url: string | null;
  };
  content: StudentLearningDocument;
  progress: StudentLearningProgress;
}

export interface StudentLearningProgressUpdate {
  completed_sections: string[];
  completed_activities: string[];
}

export interface StudentPracticeAnswerResponse {
  question_id: string;
  is_correct: boolean;
  submitted_answer: string;
  correct_answer: string;
  explanation: string;
  hint: string | null;
  attempts: number;
  score: number | null;
  progress_status: StudentLearningStatus;
}

export interface StudentLearningProgressResponse {
  status: StudentLearningStatus;
  score: number | null;
  attempts_count: number;
  activity_progress: StudentLearningProgress["activity_progress"];
}

// =====================================================
// STUDENT SERVICE
// =====================================================

export const StudentService = {
  // =====================================
  // CLASSES
  // =====================================

  getClasses: async () => {
    const { data } = await api.get("/student/classes");
    return data;
  },

  // =====================================
  // RESULTS
  // =====================================

  getResults: async (sessionId: string, termId: string) => {
    const { data } = await api.get("/student/results", {
      params: {
        session_id: sessionId,
        term_id: termId,
      },
    });

    return data;
  },

  // =====================================
  // DOWNLOAD REPORT CARD
  // =====================================

  downloadReportCard: async (sessionId: string, termId: string) => {
    const response = await api.get("/student/results/download", {
      params: {
        session_id: sessionId,
        term_id: termId,
      },
      responseType: "blob",
    });

    const url = window.URL.createObjectURL(new Blob([response.data]));

    const link = document.createElement("a");

    link.href = url;
    link.setAttribute("download", "report_card.pdf");

    document.body.appendChild(link);
    link.click();

    link.remove();
    window.URL.revokeObjectURL(url);
  },

  // =====================================
  // ATTENDANCE
  // =====================================

  getAttendance: async (sessionId: string, termId: string) => {
    const { data } = await api.get("/student/attendance", {
      params: {
        session_id: sessionId,
        term_id: termId,
      },
    });

    return data;
  },

  // =====================================
  // ATTENDANCE SUMMARY
  // =====================================

  getAttendanceSummary: async (sessionId: string, termId: string) => {
    const { data } = await api.get("/student/attendance/summary", {
      params: {
        session_id: sessionId,
        term_id: termId,
      },
    });

    return data;
  },

  // =====================================
  // STUDENT DASHBOARD
  // =====================================

  getDashboard: async () => {
    const { data } = await api.get("/student/dashboard");
    return data;
  },

  // =====================================
  // LEARNING CENTRE
  // =====================================

  getLearningCentre: async (
    weekNumber?: number,
  ): Promise<StudentLearningCentreResponse> => {
    const { data } = await api.get("/student/learning-centre", {
      params: weekNumber !== undefined ? { week_number: weekNumber } : {},
    });

    return data;
  },

  // =====================================
  // GET ONE LEARNING LESSON
  // =====================================

  getLearningContent: async (
    contentId: string,
  ): Promise<StudentLearningContentResponse> => {
    const { data } = await api.get(`/student/learning-centre/${contentId}`);

    return data;
  },

  // =====================================
  // UPDATE LESSON PROGRESS
  // =====================================

  updateLearningProgress: async (
    contentId: string,
    payload: StudentLearningProgressUpdate,
  ): Promise<StudentLearningProgressResponse> => {
    const { data } = await api.patch(
      `/student/learning-centre/${contentId}/progress`,
      payload,
    );

    return data;
  },

  // =====================================
  // SUBMIT PRACTICE ANSWER
  // =====================================

  submitPracticeAnswer: async (
    contentId: string,
    questionId: string,
    answer: string,
  ): Promise<StudentPracticeAnswerResponse> => {
    const { data } = await api.post(
      `/student/learning-centre/${contentId}/practice/${encodeURIComponent(questionId)}/answer`,
      { answer },
    );

    return data;
  },

  // =====================================
  // GET PRIVATE LESSON PROGRESS
  // =====================================

  getLessonProgress: async (
    contentId: string,
  ): Promise<StudentLearningProgressResponse> => {
    const { data } = await api.get(
      `/student/learning-centre/${contentId}/progress`,
    );

    return data;
  },
};
