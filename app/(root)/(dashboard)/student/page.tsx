"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Sparkles } from "lucide-react";

import { StudentService } from "@/app/services/student.service";
import { AcademicSetupService } from "@/app/services/academicSetup.service";
import { useAuthStore } from "@/app/store/auth-store";

import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { AttendanceOverview } from "@/components/dashboard/attendance-overview";
import { StatCard } from "@/components/dashboard/stats-card";

export default function StudentDashboardPage() {
  const [dashboard, setDashboard] = useState<any>(null);
  const [academic, setAcademic] = useState<any>(null);

  const loading = useAuthStore((s) => s.isLoading);
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    if (loading) return;
    if (!user || !token) return;

    let cancelled = false;

    async function loadData() {
      try {
        const [dashboardData, academicData] = await Promise.all([
          StudentService.getDashboard(),
          AcademicSetupService.getCurrentAcademicPeriod(),
        ]);

        if (cancelled) return;

        setDashboard(dashboardData);
        setAcademic(academicData);
      } catch (error) {
        console.error("Dashboard load failed:", error);
      }
    }

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [loading, user, token]);

  if (loading || !dashboard || !academic) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8">
      <DashboardHeader title={`Welcome, ${dashboard.student_name}`} />

      {/* Current Academic Period */}
      <div className="rounded-xl border bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Session
            </p>
            <p className="font-semibold">
              {academic?.session_name ?? "Not set"}
            </p>
          </div>

          <div className="hidden h-8 w-px bg-slate-200 sm:block" />

          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">
              Term
            </p>
            <p className="font-semibold">{academic?.term_name ?? "Not set"}</p>
          </div>
        </div>
      </div>

      {/* Dashboard Statistics */}
      <div className={`grid gap-4 sm:grid-cols-2 ${dashboard.show_result_positions === false ? "xl:grid-cols-3" : "xl:grid-cols-4"}`}>
        <StatCard title="Average Score" value={dashboard.average_score ?? 0} />

        {dashboard.show_result_positions !== false && (
          <StatCard title="Class Position" value={dashboard.position ?? "-"} />
        )}

        <StatCard
          title="Attendance Rate"
          value={`${dashboard.attendance?.attendance_rate ?? 0}%`}
        />

        <StatCard title="Current Class" value={dashboard.class_name ?? "-"} />
      </div>

      {/* Learning Centre Shortcut */}
      <Link
        href="/student/learning-centre"
        className="group block overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white p-5 shadow-sm transition hover:border-[#3b71e8]/40 hover:shadow-md sm:p-6"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#3b71e8] text-white shadow-sm">
              <BookOpen size={24} />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-[#1f1f1f]">
                  Learning Centre
                </h2>

                <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-1 text-xs font-semibold text-orange-700">
                  <Sparkles size={12} />
                  Learn and practise
                </span>
              </div>

              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                Access your weekly lessons, study solved examples, complete
                learning activities and practise questions with instant
                feedback.
              </p>
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#3b71e8] px-5 py-3 text-sm font-semibold text-white transition group-hover:bg-[#2d5fc9]">
            Open Learning Centre
            <ArrowRight
              size={17}
              className="transition-transform group-hover:translate-x-1"
            />
          </span>
        </div>
      </Link>

      {/* Attendance */}
      <AttendanceOverview
        present={dashboard.attendance?.present ?? 0}
        absent={dashboard.attendance?.absent ?? 0}
        late={dashboard.attendance?.late ?? 0}
        rate={dashboard.attendance?.attendance_rate ?? 0}
      />
    </div>
  );
}
