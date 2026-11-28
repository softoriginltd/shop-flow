"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import {
  Camera,
  Check,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import type { AxiosError } from "axios";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import Axios from "@/hooks/useAxios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  clearStoredAuthUser,
  setStoredAuthUser,
  type StoredAuthUser,
} from "@/lib/auth-storage";
import { useAuth } from "@/hooks/useAuth";

type Profile = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatar: string | null;
  type: string;
  status: string;
  lastLogin: string | null;
  createdAt: string;
  updatedAt: string;
};

const unwrap = (x: unknown) => {
  const p = x as { data?: unknown };
  return (
    p?.data && typeof p.data === "object" && "user" in p.data
      ? (p.data as { user?: unknown }).user
      : p?.data
  ) as Profile;
};

const errorMessage = (e: unknown) =>
  (e as AxiosError<{ message?: string }>)?.response?.data?.message ||
  "Unable to update your profile.";

export default function ProfilePage() {
  const { user, logoutLocalUser } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null),
    [name, setName] = useState(""),
    [phone, setPhone] = useState(""),
    [avatar, setAvatar] = useState(""),
    [file, setFile] = useState<File | null>(null),
    [preview, setPreview] = useState(""),
    [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false),
    [success, setSuccess] = useState(false),
    [error, setError] = useState(""),
    [currentPassword, setCurrentPassword] = useState(""),
    [newPassword, setNewPassword] = useState(""),
    [confirmPassword, setConfirmPassword] = useState(""),
    [passwordSaving, setPasswordSaving] = useState(false),
    [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    let active = true;
    Axios.get("/users/me", { withCredentials: true })
      .then((r) => {
        if (!active) return;
        const p = unwrap(r.data);
        setProfile(p);
        setName(p.name);
        setPhone(p.phone || "");
        setAvatar(p.avatar || "");
        setPreview(p.avatar || "");
      })
      .catch((e) => {
        if (active) {
          const p = user as Profile | null;
          if (p) {
            setProfile(p);
            setName(p.name);
            setPhone(p.phone || "");
            setAvatar(p.avatar || "");
            setPreview(p.avatar || "");
          }
          setError(errorMessage(e));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(
    () => () => {
      if (preview.startsWith("blob:")) URL.revokeObjectURL(preview);
    },
    [preview]
  );

  const choose = (f: File | null) => {
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setSuccess(false);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("Name is required.");
    setSaving(true);
    setError("");
    setSuccess(false);
    try {
      let nextAvatar = avatar;
      if (file) {
        const body = new FormData();
        body.append("file", file);
        const upload = await Axios.post("/media/upload", body, {
          withCredentials: true,
          headers: { "Content-Type": "multipart/form-data" },
        });
        const media = upload.data?.data ?? upload.data;
        nextAvatar = media.url;
      }
      const response = await Axios.patch(
        "/users/me",
        { name: name.trim(), phone: phone.trim(), avatar: nextAvatar },
        { withCredentials: true }
      );
      const next = unwrap(response.data);
      setProfile(next);
      setAvatar(next.avatar || "");
      setPreview(next.avatar || "");
      setFile(null);
      setStoredAuthUser(next as StoredAuthUser);
      setSuccess(true);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");

    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    setPasswordSaving(true);
    try {
      await Axios.post(
        "/auth/change-password",
        { currentPassword, newPassword },
        { withCredentials: true },
      );
      clearStoredAuthUser();
      logoutLocalUser();
      toast.success("Password changed successfully. Please log in again.", {
        position: "top-right",
      });
      router.push("/login");
    } catch (e) {
      setPasswordError(
        (e as AxiosError<{ message?: string }>)?.response?.data?.message ||
          "Unable to change your password.",
      );
    } finally {
      setPasswordSaving(false);
    }
  };

  const initials = (name || profile?.email || "AD")
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toUpperCase();

  return (
    <section className="mx-auto container space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <p className="text-sm font-medium text-primary">Account settings</p>
        <h1 className="mt-1 text-3xl font-semibold text-secondary">My profile</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Manage your personal information and account identity.
        </p>
      </div>

      {loading ? (
        <Card>
          <CardContent className="flex min-h-72 items-center justify-center text-muted-foreground">
            <Loader2 className="mr-2 animate-spin" />
            Loading profile...
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <Card className="border-0 shadow-sm">
            <CardContent className="flex flex-col items-center p-6 text-center">
              <div className="relative">
                <div className="relative flex size-32 items-center justify-center overflow-hidden rounded-full bg-secondary text-3xl font-semibold text-white ring-8 ring-primary/10">
                  {preview ? (
                    <Image
                      src={preview}
                      alt={name || "Profile avatar"}
                      fill
                      sizes="112px"
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    initials
                  )}
                </div>
                <label className="absolute bottom-0 right-0 flex size-10 cursor-pointer items-center justify-center rounded-full border-4 border-white bg-primary text-white shadow-md">
                  <Camera className="size-4" />
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                    className="hidden"
                    onChange={(e) => choose(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
              <h2 className="mt-5 text-lg font-semibold text-secondary">
                {name || "Your name"}
              </h2>
              <p className="mt-1 break-all text-sm text-muted-foreground">
                {profile?.email || user?.email}
              </p>
              <span className="mt-4 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                {profile?.type || user?.type || "ADMIN"}
              </span>
              <p className="mt-5 text-xs leading-5 text-muted-foreground">
                Use a clear profile image so your team can identify you quickly.
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardHeader className="border-b">
              <CardTitle className="flex items-center gap-2 text-lg text-secondary">
                <UserRound className="size-5 text-primary" />
                Personal information
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <form onSubmit={save} className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="space-y-2">
                    <span className="text-sm font-medium text-secondary">Full name</span>
                    <Input
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setSuccess(false);
                      }}
                      placeholder="Your full name"
                    />
                  </label>
                  <label className="space-y-2">
                    <span className="flex items-center gap-2 text-sm font-medium text-secondary">
                      <Mail className="size-4 text-muted-foreground" />
                      Email address
                    </span>
                    <Input
                      value={profile?.email || user?.email || ""}
                      disabled
                      className="bg-muted/40"
                    />
                  </label>
                  <label className="space-y-2">
                    <span className="flex items-center gap-2 text-sm font-medium text-secondary">
                      <Phone className="size-4 text-muted-foreground" />
                      Phone number
                    </span>
                    <Input
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        setSuccess(false);
                      }}
                      placeholder="01XXXXXXXXX"
                    />
                  </label>
                  <label className="space-y-2">
                    <span className="flex items-center gap-2 text-sm font-medium text-secondary">
                      <ShieldCheck className="size-4 text-muted-foreground" />
                      Account status
                    </span>
                    <Input
                      value={profile?.status || "ACTIVE"}
                      disabled
                      className="bg-muted/40"
                    />
                  </label>
                </div>

                {file && (
                  <p className="rounded-lg bg-primary/5 px-3 py-2 text-sm text-primary">
                    Selected image: {file.name}
                  </p>
                )}
                {error && (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                    {error}
                  </p>
                )}
                {success && (
                  <p className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                    <Check className="size-4" />
                    Profile updated successfully.
                  </p>
                )}

                <div className="flex justify-end border-t pt-5">
                  <Button disabled={saving} className="min-w-32">
                    {saving && <Loader2 className="animate-spin" />}
                    {saving ? "Saving..." : "Save changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      <Card className="border-0 shadow-sm">
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-lg text-secondary">
            <KeyRound className="size-5 text-primary" />
            Change password
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={changePassword} className="max-w-2xl space-y-5">
            <div className="grid gap-5 sm:grid-cols-3">
              <label className="space-y-2">
                <span className="text-sm font-medium text-secondary">
                  Current password
                </span>
                <Input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  placeholder="Enter your current password"
                />
              </label>
              <label className="space-y-2">
                <span className="text-sm font-medium text-secondary">
                  New password
                </span>
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  placeholder="At least 8 characters"
                />
              </label>
              <label className="space-y-2">
                <span className="text-sm font-medium text-secondary">
                  Confirm new password
                </span>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  placeholder="Re-enter your new password"
                />
              </label>
            </div>

            {passwordError && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                {passwordError}
              </p>
            )}

            <div className="flex justify-end border-t pt-5">
              <Button disabled={passwordSaving} className="min-w-36">
                {passwordSaving && <Loader2 className="animate-spin" />}
                {passwordSaving ? "Changing..." : "Change password"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </section>
  );
}
