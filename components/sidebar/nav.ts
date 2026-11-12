import {
  LayoutDashboard,
  School,
  GraduationCap,
  Users,
  BookOpen,
  ClipboardCheck,
  Calendar,
  CalendarDays,
  Settings,
  Shield,
  UserPlus,
  FileText,
  PlusCircle,
  BarChart3,
  UserCog,
  BookCopy,
  Store,
  Wallet,
} from "lucide-react";

import { SidebarGroup } from "./types";
import { getClassChildren } from "./class-nav";

export function getSidebarNavigation(
  classId?: string,
): Record<string, SidebarGroup[]> {
  return {
    STUDENT: [
      {
        title: "",
        items: [
          {
            label: "Dashboard",
            href: "/student",
            icon: LayoutDashboard,
            exact: true,
          },
          {
            label: "CBT",
            icon: GraduationCap,
            href: "/student/cbt",

            children: [
              { label: "Take CBT", href: "/student/cbt", exact: true },
              { label: "view Results", href: "/student/cbt/history" },
            ],
          },
          {
            label: "Learning Centre",
            href: "/student/learning-centre",
            icon: BookOpen,
          },
          {
            label: "Attendance",
            href: "/student/attendance",
            icon: ClipboardCheck,
          },
          {
            label: "Results",
            href: "/student/results",
            icon: GraduationCap,
          },
          {
            label: "Profile",
            href: "/student/profile",
            icon: Settings,
          },
        ],
      },
    ],

    TEACHER: [
      {
        title: "",
        items: [
          {
            label: "Dashboard",
            href: "/teacher",
            icon: LayoutDashboard,
            exact: true,
          },
          {
            label: "Classes",
            href: "/teacher/classes",
            icon: School,
          },
          {
            label: "Lessons",
            href: "/teacher/lessons",
            icon: BookOpen,
          },
          {
            label: "Attendance",
            href: "/teacher/attendance",
            icon: ClipboardCheck,
          },
          {
            label: "Results",
            icon: GraduationCap,
            href: "/teacher/results",
          },
          {
            label: "Profile",
            href: "/teacher/profile",
            icon: Settings,
          },
        ],
      },
    ],

    PARENT: [
      {
        title: "",
        items: [
          {
            label: "Dashboard",
            href: "/parent",
            icon: LayoutDashboard,
          },
          {
            label: "My Children",
            href: "/parent/children",
            icon: Users,
          },
          {
            label: "Profile",
            href: "/parent/profile",
            icon: Settings,
          },
        ],
      },
    ],

    SCHOOL_ADMIN: [
      {
        title: "",
        items: [
          {
            label: "Dashboard",
            href: "/school-admin",
            icon: LayoutDashboard,
            exact: true,
          },
          {
            label: "CBT",
            href: "/school-admin/cbt",
            icon: GraduationCap,
            children: [
              { label: "CBT Exams", href: "/school-admin/cbt/exams" },
              { label: "CBT Results", href: "/school-admin/cbt/results" },
            ],
          },

          {
            label: "Academic Setup",
            href: "/school-admin/academic-structure",
            icon: GraduationCap,
          },

          {
            label: "Classes",
            href: "/school-admin/classes",
            icon: School,
            children: getClassChildren(classId),
          },

          {
            label: "Students",
            href: "/school-admin/students",
            icon: GraduationCap,
          },

          {
            label: "Teachers",
            href: "/school-admin/teachers",
            icon: UserCog,
          },

          {
            label: "Subjects",
            href: "/school-admin/subjects",
            icon: BookCopy,
          },

          {
            label: "Attendance",
            href: "/school-admin/attendance",
            icon: ClipboardCheck,
          },
          {
            label: "Manage Finance",
            href: "/school-admin/finance",
            icon: Wallet,
          },
          {
            label: "Alf Tracking",
            href: "/school-admin/alf",
            icon: BookOpen,
          },

          {
            label: "Results",
            href: "/school-admin/results",
            icon: BarChart3,
          },

          {
            label: "Lesson Notes",
            href: "/school-admin/lessons",
            icon: BookOpen,
          },

          {
            label: "Registrations",
            href: "/school-admin/registrations",
            icon: UserPlus,
          },

          {
            label: "Settings",
            href: "/school-admin/settings",
            icon: Settings,
          },
        ],
      },
    ],

    SUPER_ADMIN: [
      {
        title: "",
        items: [
          {
            exact: true,
            label: "Dashboard",
            href: "/admin",
            icon: LayoutDashboard,
          },

          {
            label: "Schools",
            href: "/admin/schools",
            icon: School,
          },
          {
            label: "Sessions",
            href: "/admin/sessions",
            icon: Calendar,
          },

          {
            label: "Terms",
            href: "/admin/terms",
            icon: CalendarDays,
          },
          {
            label: "Admins",
            href: "/admin/admins",
            icon: Shield,
          },

          {
            label: "Users",
            href: "/admin/users",
            icon: Users,
          },

          {
            label: "Create Blog",
            href: "/admin/blogs/create",
            icon: PlusCircle,
          },

          {
            label: "Blogs",
            href: "/admin/blogs",
            icon: FileText,
          },

          {
            label: "Learning Centre",
            href: "/admin/lessons",
            icon: BookOpen,
          },
          {
            label: "Market Vendors",
            href: "/admin/marketplace/vendors",
            icon: Store,
          },

          {
            label: "Settings",
            href: "/admin/settings",
            icon: Settings,
          },
        ],
      },
    ],
  };
}
