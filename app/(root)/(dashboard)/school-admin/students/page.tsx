"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import {
  Search,
  Pencil,
  Copy,
  KeyRound,
  User,
  School,
  Mail,
  Users,
  Loader2,
  Trash2,
} from "lucide-react";

import { SchoolAdminService } from "@/app/services/school-admin.service";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DeleteConfirmDialog } from "@/components/modal/delete-confirm-dialog";

/* =========================================================
   TYPES
========================================================= */

interface StudentProfile {
  gender?: string | null;
  date_of_birth?: string | null;
  admission_date?: string | null;
}

interface Student {
  id: string;

  first_name: string | null;
  last_name: string | null;
  email: string;

  username: string;
  password: string;

  class_name?: string | null;

  gender?: string | null;
  date_of_birth?: string | null;
  admission_date?: string | null;

  student_profile?: StudentProfile | null;

  is_active?: boolean;
  created_at?: string;
}

interface UpdateStudentPayload {
  first_name: string;
  last_name: string;
  email: string;
  gender: string;
  date_of_birth: string | null;
  admission_date: string | null;
  class_name: string;
}

/* =========================================================
   COMPONENT
========================================================= */

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");

  /* Dialog */
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  /* Editable fields */
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [gender, setGender] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [admissionDate, setAdmissionDate] = useState("");
  const [className, setClassName] = useState("");

  /* =========================================================
     LOAD STUDENTS
  ========================================================= */

  async function loadStudents(showLoader = true) {
    try {
      if (showLoader) {
        setLoading(true);
      }

      const response = await SchoolAdminService.getSchoolStudents();

      setStudents(Array.isArray(response?.students) ? response.students : []);
    } catch (error) {
      console.error("Failed to load students:", error);
      toast.error("Failed to load students.");
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    void Promise.resolve().then(() => loadStudents());
  }, []);

  /* =========================================================
     FILTER STUDENTS
  ========================================================= */

  const filteredStudents = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) {
      return students;
    }

    return students.filter((student) => {
      const fullName =
        `${student.first_name ?? ""} ${student.last_name ?? ""}`.toLowerCase();

      return (
        fullName.includes(term) ||
        (student.email ?? "").toLowerCase().includes(term) ||
        (student.username ?? "").toLowerCase().includes(term) ||
        (student.class_name ?? "").toLowerCase().includes(term)
      );
    });
  }, [students, search]);

  /* =========================================================
     OPEN EDIT DIALOG
  ========================================================= */

  function openEdit(student: Student) {
    setSelectedStudent(student);

    const profile = student.student_profile;

    setFirstName(student.first_name ?? "");
    setLastName(student.last_name ?? "");
    setEmail(student.email ?? "");

    setGender(profile?.gender ?? student.gender ?? "");

    setDateOfBirth(
      profile?.date_of_birth?.slice(0, 10) ??
        student.date_of_birth?.slice(0, 10) ??
        "",
    );

    setAdmissionDate(
      profile?.admission_date?.slice(0, 10) ??
        student.admission_date?.slice(0, 10) ??
        "",
    );

    setClassName(student.class_name ?? "");

    setEditDialogOpen(true);
  }

  /* =========================================================
     CLOSE EDIT DIALOG
  ========================================================= */

  function closeEditDialog(open: boolean) {
    if (saving) return;

    setEditDialogOpen(open);

    if (!open) {
      setSelectedStudent(null);
    }
  }

  /* =========================================================
     UPDATE STUDENT
  ========================================================= */

  async function saveStudent() {
    if (!selectedStudent) return;

    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      toast.error(
        "Please complete the student's first name, last name and email.",
      );
      return;
    }

    if (!gender) {
      toast.error("Please select the student's gender.");
      return;
    }

    if (!className.trim()) {
      toast.error("Please enter the student's class.");
      return;
    }

    const payload: UpdateStudentPayload = {
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      email: email.trim(),
      gender,
      date_of_birth: dateOfBirth || null,
      admission_date: admissionDate || null,
      class_name: className.trim(),
    };

    try {
      setSaving(true);

      await SchoolAdminService.updateStudent(selectedStudent.id, payload);

      toast.success("Student updated successfully.");

      setEditDialogOpen(false);
      setSelectedStudent(null);

      await loadStudents(false);
    } catch (error: any) {
      console.error("Failed to update student:", error);

      const message =
        error?.response?.data?.detail ??
        error?.response?.data?.message ??
        "Failed to update student.";

      toast.error(
        typeof message === "string" ? message : "Failed to update student.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteStudent(student: Student) {
    try {
      await SchoolAdminService.deleteStudent(student.id);
      toast.success("Student removed from the active directory. Historical records were preserved.");
      await loadStudents(false);
    } catch (error: any) {
      const message = error?.response?.data?.detail ?? "Unable to delete student.";
      toast.error(typeof message === "string" ? message : "Unable to delete student.");
    }
  }

  /* =========================================================
     COPY STUDENT CREDENTIALS
  ========================================================= */

  async function copyCredentials(student: Student) {
    try {
      await navigator.clipboard.writeText(
        `Username: ${student.username}\nPassword: ${student.password}`,
      );

      toast.success("Credentials copied.");
    } catch (error) {
      console.error("Unable to copy credentials:", error);
      toast.error("Unable to copy credentials.");
    }
  }

  /* =========================================================
     SUMMARY VALUES
  ========================================================= */

  const activeStudents = students.filter((student) => student.is_active).length;
  const deactivatedStudents = students.length - activeStudents;

  const assignedStudents = students.filter(
    (student) => student.class_name && student.class_name.trim() !== "",
  ).length;

  const credentialsGenerated = students.filter(
    (student) => student.username && student.password,
  ).length;

  /* =========================================================
     LOADING STATE
  ========================================================= */

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />

          <p className="text-sm text-muted-foreground">Loading students...</p>
        </div>
      </div>
    );
  }

  /* =========================================================
     PAGE
  ========================================================= */

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-4 sm:p-6 lg:p-8">
      {/* =====================================================
          SUMMARY CARDS
      ===================================================== */}

      <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">Total Students</p>

              <p className="mt-2 text-3xl font-bold">{students.length}</p>
              <p className="mt-1 text-xs text-muted-foreground">{activeStudents} active · {deactivatedStudents} deactivated</p>
            </div>

            <div className="rounded-xl bg-blue-100 p-4">
              <User className="h-7 w-7 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">Assigned Classes</p>

              <p className="mt-2 text-3xl font-bold">{assignedStudents}</p>
            </div>

            <div className="rounded-xl bg-emerald-100 p-4">
              <School className="h-7 w-7 text-emerald-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">
                Credentials Generated
              </p>

              <p className="mt-2 text-3xl font-bold">{credentialsGenerated}</p>
            </div>

            <div className="rounded-xl bg-violet-100 p-4">
              <KeyRound className="h-7 w-7 text-violet-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* =====================================================
          STUDENT DIRECTORY
      ===================================================== */}

      <Card className="shadow-sm">
        <CardHeader className="border-b">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Student Directory</CardTitle>

              <p className="mt-1 text-sm text-muted-foreground">
                Manage active and deactivated students. Deactivated students remain listed so they can be permanently removed when required.
              </p>
            </div>

            <div className="text-sm text-muted-foreground">
              {filteredStudents.length} of {students.length} students
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5 pt-6">
          {/* SEARCH */}

          <div className="relative max-w-md">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />

            <Input
              className="pl-10"
              placeholder="Search student, class, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* TABLE */}

          {filteredStudents.length === 0 ? (
            <div className="py-12 text-center">
              <Users className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />

              <p className="font-medium">No students found.</p>

              <p className="mt-1 text-sm text-muted-foreground">
                Try changing your search term.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border">
              <table className="w-full min-w-[950px]">
                <thead className="bg-muted/60">
                  <tr>
                    <th className="px-5 py-4 text-left text-sm font-semibold">
                      Student
                    </th>

                    <th className="px-5 py-4 text-left text-sm font-semibold">
                      Email
                    </th>

                    <th className="px-5 py-4 text-left text-sm font-semibold">
                      Class
                    </th>
                    <th className="px-5 py-4 text-left text-sm font-semibold">
                      Status
                    </th>

                    <th className="px-5 py-4 text-left text-sm font-semibold">
                      Username
                    </th>

                    <th className="px-5 py-4 text-left text-sm font-semibold">
                      Password
                    </th>

                    <th className="px-5 py-4 text-right text-sm font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredStudents.map((student) => {
                    const fullName =
                      `${student.first_name ?? ""} ${student.last_name ?? ""}`.trim() ||
                      "No Name";

                    return (
                      <tr
                        key={student.id}
                        className="border-t transition-colors hover:bg-muted/30"
                      >
                        {/* STUDENT */}

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                              {student.first_name?.charAt(0) ?? ""}
                              {student.last_name?.charAt(0) ?? ""}
                            </div>

                            <div>
                              <p className="font-semibold">{fullName}</p>

                              <p className="text-xs text-muted-foreground">
                                Student
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* EMAIL */}

                        <td className="px-5 py-4 text-sm">
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />

                            <span>{student.email}</span>
                          </div>
                        </td>

                        {/* CLASS */}

                        <td className="px-5 py-4">
                          {student.class_name ? (
                            <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700">
                              {student.class_name}
                            </span>
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              Not Assigned
                            </span>
                          )}
                        </td>

                        {/* STATUS */}
                        <td className="px-5 py-4">
                          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${student.is_active ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>
                            {student.is_active ? "Active" : "Deactivated"}
                          </span>
                        </td>

                        {/* USERNAME */}

                        <td className="px-5 py-4">
                          <div className="rounded-md bg-muted px-3 py-2 font-mono text-sm">
                            {student.username}
                          </div>
                        </td>

                        {/* PASSWORD */}

                        <td className="px-5 py-4">
                          <div className="rounded-md bg-muted px-3 py-2 font-mono text-sm">
                            {student.password}
                          </div>
                        </td>

                        {/* ACTIONS */}

                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => copyCredentials(student)}
                            >
                              <Copy className="mr-2 h-4 w-4" />
                              Copy
                            </Button>

                            {student.is_active && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openEdit(student)}
                              >
                                <Pencil className="mr-2 h-4 w-4" />
                                Edit
                              </Button>
                            )}
                            {student.is_active && (
                              <DeleteConfirmDialog
                                title="Deactivate student?"
                                description={`Deactivate ${fullName}? They will no longer be able to sign in or appear in active student pickers. Their school records will be preserved, and you can permanently remove them later.`}
                                onConfirm={() => deleteStudent(student)}
                                trigger={
                                  <Button size="sm" variant="outline">
                                    Deactivate
                                  </Button>
                                }
                              />
                            )}
                            <DeleteConfirmDialog
                              title="Permanently remove student from this school?"
                              description={`This will permanently detach ${fullName} from this school and deactivate their account. Historical results, attendance and financial records will be retained for school audit purposes. This action cannot be undone from this school.`}
                              onConfirm={async () => {
                                try {
                                  await SchoolAdminService.permanentlyRemoveStudent(student.id);
                                  toast.success(`${fullName} was permanently removed from this school.`);
                                  await loadStudents(false);
                                } catch (error: any) {
                                  toast.error(error?.response?.data?.detail ?? "Unable to remove student.");
                                }
                              }}
                              trigger={
                                <Button size="sm" variant="destructive">
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Remove
                                </Button>
                              }
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* =====================================================
          EDIT STUDENT DIALOG
      ===================================================== */}

      <Dialog open={editDialogOpen} onOpenChange={closeEditDialog}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Edit Student</DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* ===============================================
                PERSONAL INFORMATION
            =============================================== */}

            <div className="space-y-4">
              <div>
                <h3 className="font-semibold">Personal Information</h3>

                <p className="text-sm text-muted-foreground">
                  Update the student&apos;s personal details.
                </p>
              </div>

              {/* FIRST NAME AND LAST NAME */}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">First Name</label>

                  <Input
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="First name"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Last Name</label>

                  <Input
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Last name"
                  />
                </div>
              </div>

              {/* EMAIL */}

              <div className="space-y-2">
                <label className="text-sm font-medium">Email Address</label>

                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                />
              </div>

              {/* GENDER */}

              <div className="space-y-2">
                <label className="text-sm font-medium">Gender</label>

                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Select gender</option>

                  <option value="Male">Male</option>

                  <option value="Female">Female</option>
                </select>
              </div>

              {/* DATE OF BIRTH AND ADMISSION DATE */}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Date of Birth</label>

                  <Input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Admission Date</label>

                  <Input
                    type="date"
                    value={admissionDate}
                    onChange={(e) => setAdmissionDate(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* ===============================================
                ACADEMIC INFORMATION
            =============================================== */}

            <div className="space-y-4 border-t pt-5">
              <div>
                <h3 className="font-semibold">Academic Information</h3>

                <p className="text-sm text-muted-foreground">
                  Update the student&apos;s current class assignment.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Class</label>

                <Input
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="Enter class name"
                />

                <p className="text-xs text-muted-foreground">
                  Enter the name of the class the student should be assigned to.
                </p>
              </div>
            </div>

            {/* ===============================================
                LOGIN CREDENTIALS
            =============================================== */}

            <div className="space-y-4 rounded-xl border bg-muted/40 p-4">
              <div>
                <h3 className="font-semibold">Login Credentials</h3>

                <p className="text-sm text-muted-foreground">
                  Student account login information.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {/* USERNAME */}

                <div>
                  <p className="mb-1 text-xs text-muted-foreground">Username</p>

                  <p className="break-all rounded-md bg-background px-3 py-2 font-mono text-sm font-semibold">
                    {selectedStudent?.username || "Not available"}
                  </p>
                </div>

                {/* PASSWORD */}

                <div>
                  <p className="mb-1 text-xs text-muted-foreground">Password</p>

                  <p className="break-all rounded-md bg-background px-3 py-2 font-mono text-sm font-semibold">
                    {selectedStudent?.password || "Not available"}
                  </p>
                </div>
              </div>

              <Button
                className="w-full"
                variant="secondary"
                onClick={() => {
                  if (selectedStudent) {
                    void copyCredentials(selectedStudent);
                  }
                }}
                disabled={!selectedStudent}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copy Credentials
              </Button>
            </div>

            {/* ===============================================
                SAVE BUTTON
            =============================================== */}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => closeEditDialog(false)}
              >
                Cancel
              </Button>

              <Button type="button" onClick={saveStudent} disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
