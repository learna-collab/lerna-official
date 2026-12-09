/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

import { SchoolSettingService } from "@/app/services/school-setting.service";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export default function SchoolAdminSettingsPage() {
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingPassword, setLoadingPassword] = useState(false);
  const [loadingLogo, setLoadingLogo] = useState(false);
  const [loadingStamp, setLoadingStamp] = useState(false);
  const [savingResultPreferences, setSavingResultPreferences] = useState(false);
  const [savingScoreRatio, setSavingScoreRatio] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  const [schoolName, setSchoolName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [adminFirstName, setAdminFirstName] = useState("");
  const [adminLastName, setAdminLastName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [officialStampUrl, setOfficialStampUrl] = useState("");
  const [showResultPositions, setShowResultPositions] = useState(true);
  // The ratio is expressed as Exam:CA. 60:40 preserves the application's previous/default allocation.
  const [resultScoreRatio, setResultScoreRatio] = useState<"60:40" | "50:50" | "70:30">("60:40");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [selectedLogo, setSelectedLogo] = useState<File | null>(null);
  const [selectedStamp, setSelectedStamp] = useState<File | null>(null);

  async function loadSettings() {
    try {
      setInitialLoading(true);

      const [data, adminProfile] = await Promise.all([
        SchoolSettingService.getSettings(),
        SchoolSettingService.getAdminProfile(),
      ]);

      setAdminFirstName(adminProfile.first_name ?? "");
      setAdminLastName(adminProfile.last_name ?? "");
      setSchoolName(data.name ?? "");
      setEmail(data.email ?? "");
      setPhone(data.phone ?? "");
      setAddress(data.address ?? "");
      setContactPerson(data.contact_person ?? "");
      setLogoUrl(data.logo_url ?? "");
      setOfficialStampUrl(data.official_stamp_url ?? "");
      setShowResultPositions(data.show_result_positions ?? true);
      setResultScoreRatio(data.result_score_ratio ?? "60:40");
    } catch {
      toast.error("Failed to load school settings.");
    } finally {
      setInitialLoading(false);
    }
  }

  useEffect(() => {
    void Promise.resolve().then(loadSettings);
  }, []);

  async function saveProfile() {
    try {
      setLoadingProfile(true);

      if (!adminFirstName.trim() || !adminLastName.trim()) {
        toast.error("Enter the administrator's first and last name.");
        return;
      }

      await Promise.all([
        SchoolSettingService.updateSettings({
          name: schoolName,
          email,
          phone,
          address,
          contact_person: contactPerson,
        }),
        SchoolSettingService.updateAdminProfile({
          first_name: adminFirstName.trim(),
          last_name: adminLastName.trim(),
        }),
      ]);

      toast.success("School and administrator details updated.");
    } catch (error: any) {
      toast.error(error?.response?.data?.detail ?? "Failed to update profile.");
    } finally {
      setLoadingProfile(false);
    }
  }

  async function changePassword() {
    if (!currentPassword || !newPassword) {
      toast.error("Please complete all password fields.");
      return;
    }

    try {
      setLoadingPassword(true);

      await SchoolSettingService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });

      toast.success("Password changed successfully.");

      setCurrentPassword("");
      setNewPassword("");
    } catch (error: any) {
      toast.error(
        error?.response?.data?.detail ?? "Unable to change password.",
      );
    } finally {
      setLoadingPassword(false);
    }
  }

  async function saveResultPreferences() {
    try {
      setSavingResultPreferences(true);
      const response = await SchoolSettingService.updateResultDisplay(
        showResultPositions,
      );
      setShowResultPositions(response.show_result_positions ?? showResultPositions);
      toast.success("Student result display preferences saved.");
    } catch (error: any) {
      toast.error(
        error?.response?.data?.detail ?? "Unable to save result display preferences.",
      );
    } finally {
      setSavingResultPreferences(false);
    }
  }

  async function saveResultScoreRatio() {
    try {
      setSavingScoreRatio(true);
      const response = await SchoolSettingService.updateResultScoreRatio(resultScoreRatio);
      setResultScoreRatio(response.result_score_ratio ?? resultScoreRatio);
      toast.success("Result score allocation saved. New result batches will use this ratio.");
    } catch (error: any) {
      toast.error(error?.response?.data?.detail ?? "Unable to save the result score allocation.");
    } finally {
      setSavingScoreRatio(false);
    }
  }

  async function uploadStamp() {
    if (!selectedStamp) {
      toast.error("Please choose an official stamp image.");
      return;
    }

    if (selectedStamp.size > 5 * 1024 * 1024) {
      toast.error("The stamp image must be 5 MB or smaller.");
      return;
    }

    try {
      setLoadingStamp(true);
      const response = await SchoolSettingService.uploadOfficialStamp(selectedStamp);
      setOfficialStampUrl(response.official_stamp_url);
      setSelectedStamp(null);
      const input = document.getElementById("official-stamp") as HTMLInputElement | null;
      if (input) input.value = "";
      toast.success("Official school stamp uploaded successfully.");
    } catch (error: any) {
      toast.error(error?.response?.data?.detail ?? "Stamp upload failed.");
    } finally {
      setLoadingStamp(false);
    }
  }

  async function uploadLogo() {
    if (!selectedLogo) {
      toast.error("Please choose a logo.");
      return;
    }

    try {
      setLoadingLogo(true);

      const response = await SchoolSettingService.uploadLogo(selectedLogo);

      setLogoUrl(response.logo_url);

      toast.success("Logo uploaded successfully.");
    } catch (error: any) {
      toast.error(error?.response?.data?.detail ?? "Logo upload failed.");
    } finally {
      setLoadingLogo(false);
    }
  }

  if (initialLoading) {
    return <div className="mx-auto max-w-5xl p-6">Loading settings...</div>;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-6">
      <div>
        <h1 className="text-3xl font-bold">School Settings</h1>

        <p className="text-muted-foreground">
          Manage your school profile and account security.
        </p>
      </div>

      {/* ========================================================= */}
      {/* SCHOOL PROFILE */}
      {/* ========================================================= */}

      <Card>
        <CardHeader>
          <CardTitle>School Profile</CardTitle>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="school-name">School Name</Label>

              <Input
                id="school-name"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Enter school name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="school-email">School Email</Label>

              <Input
                id="school-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter school email"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="school-phone">Phone Number</Label>

              <Input
                id="school-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter phone number"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="school-address">Address</Label>

              <Input
                id="school-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter school address"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="admin-first-name">Administrator First Name</Label>
              <Input id="admin-first-name" value={adminFirstName} onChange={(e) => setAdminFirstName(e.target.value)} placeholder="First name" />
            </div>

            <div className="space-y-2">
              <Label htmlFor="admin-last-name">Administrator Last Name</Label>
              <Input id="admin-last-name" value={adminLastName} onChange={(e) => setAdminLastName(e.target.value)} placeholder="Last name" />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="principal-name">Principal / Head Teacher Name (shown on report cards)</Label>
              <Input id="principal-name" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} placeholder="Enter principal or head teacher name" />
            </div>
          </div>

          <div className="flex justify-end">
            <Button onClick={saveProfile} disabled={loadingProfile}>
              {loadingProfile ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </CardContent>
      </Card>
      {/* ========================================================= */}
      {/* RESULT DISPLAY PREFERENCES */}
      {/* ========================================================= */}

      <Card>
        <CardHeader>
          <CardTitle>Student Result Display</CardTitle>
          <p className="text-sm text-muted-foreground">
            Choose whether students should see their class position on the result portal and downloadable report card.
          </p>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
            <div className="space-y-1">
              <Label htmlFor="show-result-positions" className="text-base font-semibold">
                Show class positions
              </Label>
              <p className="text-sm text-muted-foreground">
                {showResultPositions
                  ? "Class positions will appear on student results."
                  : "Class positions will be hidden from student results."}
              </p>
            </div>
            <Switch
              id="show-result-positions"
              checked={showResultPositions}
              onCheckedChange={setShowResultPositions}
              disabled={savingResultPreferences}
              aria-label="Show class positions on student results"
            />
          </div>
          <div className="flex justify-end">
            <Button onClick={saveResultPreferences} disabled={savingResultPreferences}>
              {savingResultPreferences ? "Saving..." : "Save Result Preferences"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ========================================================= */}
      {/* RESULT SCORE ALLOCATION */}
      {/* ========================================================= */}

      <Card>
        <CardHeader>
          <CardTitle>CA and Examination Score Allocation</CardTitle>
          <p className="text-sm text-muted-foreground">
            Choose how each subject's 100 marks are shared between the main examination and continuous assessment. The order below is Exam : CA.
          </p>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 md:grid-cols-[1fr_2fr] md:items-end">
            <div className="space-y-2">
              <Label htmlFor="result-score-ratio">Result score ratio (Exam : CA)</Label>
              <select
                id="result-score-ratio"
                value={resultScoreRatio}
                onChange={(event) => setResultScoreRatio(event.target.value as "60:40" | "50:50" | "70:30")}
                disabled={savingScoreRatio}
                className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="60:40">60:40 — Exam 60, CA 40 (current default)</option>
                <option value="50:50">50:50 — Exam 50, CA 50</option>
                <option value="70:30">70:30 — Exam 70, CA 30</option>
              </select>
            </div>
            <div className="rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground">
              <strong className="text-foreground">Selected limits:</strong>{" "}
              Examination /{Number(resultScoreRatio.split(":")[0])} and Continuous Assessment /{Number(resultScoreRatio.split(":")[1])}. Together they remain 100 marks. The setting applies to new result batches; saved result batches keep the ratio they were created with.
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={saveResultScoreRatio} disabled={savingScoreRatio}>
              {savingScoreRatio ? "Saving..." : "Save Score Allocation"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ========================================================= */}
      {/* SCHOOL BRANDING */}
      {/* ========================================================= */}

      <Card>
        <CardHeader>
          <CardTitle>School Branding</CardTitle>
          <p className="text-sm text-muted-foreground">Your uploaded logo is used on student report cards and downloadable result sheets.</p>
        </CardHeader>

        <CardContent className="space-y-5">
          {logoUrl && (
            <div className="relative h-32 w-32 overflow-hidden rounded-lg border bg-muted">
              <Image
                src={logoUrl}
                alt="School Logo"
                fill
                className="object-contain p-2"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="school-logo">School Logo</Label>

            <Input
              id="school-logo"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                if (file && ![
                  "image/jpeg",
                  "image/png",
                  "image/webp",
                  "image/gif",
                ].includes(file.type.toLowerCase())) {
                  toast.error("Choose a JPG, PNG, WEBP or GIF image.");
                  e.target.value = "";
                  setSelectedLogo(null);
                  return;
                }
                setSelectedLogo(file);
              }}
            />
          </div>

          <div className="flex justify-end">
            <Button
              variant="outline"
              onClick={uploadLogo}
              disabled={loadingLogo}
            >
              {loadingLogo ? "Uploading..." : "Upload Logo"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ========================================================= */}
      {/* OFFICIAL SCHOOL STAMP */}
      {/* ========================================================= */}

      <Card>
        <CardHeader>
          <CardTitle>Official School Stamp</CardTitle>
          <p className="text-sm text-muted-foreground">
            Upload the school&apos;s official stamp. It will be appended to students&apos; downloadable report cards.
          </p>
        </CardHeader>
        <CardContent className="space-y-5">
          {officialStampUrl ? (
            <div className="relative h-32 w-32 overflow-hidden rounded-lg border bg-muted">
              <Image
                src={officialStampUrl}
                alt="Official School Stamp"
                fill
                className="object-contain p-2"
              />
            </div>
          ) : (
            <div className="flex h-32 w-32 items-center justify-center rounded-lg border border-dashed bg-muted/40 p-3 text-center text-xs text-muted-foreground">
              No official stamp uploaded
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="official-stamp">Stamp Image</Label>
            <Input
              id="official-stamp"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) => {
                const file = event.target.files?.[0] ?? null;
                if (file && !["image/png", "image/jpeg", "image/webp"].includes(file.type.toLowerCase())) {
                  toast.error("Choose a PNG, JPG or WEBP stamp image.");
                  event.target.value = "";
                  setSelectedStamp(null);
                  return;
                }
                if (file && file.size > 5 * 1024 * 1024) {
                  toast.error("The stamp image must be 5 MB or smaller.");
                  event.target.value = "";
                  setSelectedStamp(null);
                  return;
                }
                setSelectedStamp(file);
              }}
            />
            <p className="text-xs text-muted-foreground">PNG, JPG or WEBP. Maximum file size: 5 MB.</p>
          </div>
          <div className="flex justify-end">
            <Button variant="outline" onClick={uploadStamp} disabled={loadingStamp || !selectedStamp}>
              {loadingStamp ? "Uploading..." : officialStampUrl ? "Replace Official Stamp" : "Upload Official Stamp"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ========================================================= */}
      {/* SECURITY */}
      {/* ========================================================= */}

      <Card>
        <CardHeader>
          <CardTitle>Security</CardTitle>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="current-password">Current Password</Label>

            <div className="relative">
              <Input
                id="current-password"
                type={showCurrentPassword ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="pr-10"
              />

              <button
                type="button"
                onClick={() => setShowCurrentPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showCurrentPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-password">New Password</Label>

            <div className="relative">
              <Input
                id="new-password"
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="pr-10"
              />

              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div className="flex justify-end">
            <Button onClick={changePassword} disabled={loadingPassword}>
              {loadingPassword ? "Updating..." : "Update Password"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ========================================================= */}
      {/* SYSTEM INFO */}
      {/* ========================================================= */}

      <Card className="border-dashed">
        <CardHeader>
          <CardTitle>System Information</CardTitle>
        </CardHeader>

        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <div className="flex justify-between">
            <span>Subscription Plan</span>
            <span className="font-medium text-foreground">Basic</span>
          </div>

          <div className="flex justify-between">
            <span>Status</span>
            <span className="font-medium text-green-600">Active</span>
          </div>

          <div className="flex justify-between">
            <span>School Code</span>
            <span className="font-medium text-foreground">
              Managed by System
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
