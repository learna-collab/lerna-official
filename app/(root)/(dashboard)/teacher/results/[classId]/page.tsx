"use client";

import { Loader2 } from "lucide-react";
import { useParams } from "next/navigation";

import { useResultWorkspace } from "@/app/hooks/useResultWorkspace";

import ResultToolbar from "../comp/ResultToolbar";
import ResultGrid from "../comp/ResultGrid";
import { BatchStatus } from "../components/types";

export default function ResultWorkspacePage() {
  const params = useParams();

  const classId = params.classId as string;

  const workspace = useResultWorkspace({
    classId,
  });

  if (workspace.loading) {
    return (
      <div className="flex min-h-[60vh] w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary sm:h-10 sm:w-10" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl min-w-0 space-y-4 px-3 py-4 sm:space-y-5 sm:px-4 md:space-y-6 md:px-6 lg:px-8">
      {/* Toolbar */}
      <div className="w-full min-w-0">
        <ResultToolbar
          mode={workspace.mode}
          status={workspace.status as BatchStatus | undefined}
          progress={workspace.progress}
          entered={workspace.entered}
          expected={workspace.expected}
          savingDraft={workspace.savingDraft}
          submitting={workspace.submitting}
          onSaveDraft={
            workspace.mode === "create"
              ? workspace.saveDraft
              : workspace.updateDraft
          }
          onSubmit={workspace.submit}
          onReload={workspace.reload}
          subjects={workspace.subjects}
          activeIndex={workspace.activeSubjectIndex}
          progressBySubject={workspace.progressBySubject}
          onSubjectChange={workspace.setActiveSubjectIndex}
          caMaxScore={workspace.caMaxScore}
          examMaxScore={workspace.examMaxScore}
        />
      </div>

      {/* Results grid */}
      <div className="w-full min-w-0 overflow-x-auto overscroll-x-contain">
        <ResultGrid
          editable={workspace.mode !== "view" && !workspace.savingDraft && !workspace.submitting}
          students={workspace.students}
          subject={workspace.activeSubject}
          records={workspace.records}
          updateCell={workspace.updateCell}
          caMaxScore={workspace.caMaxScore}
          examMaxScore={workspace.examMaxScore}
        />
      </div>
    </div>
  );
}