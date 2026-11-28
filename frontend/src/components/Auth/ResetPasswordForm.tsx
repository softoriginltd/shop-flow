"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { resetPassword } from "@/services/auth.service";
import { cn } from "@/lib/utils";
import SiteLogo from "@/components/Share/SiteLogo";

export default function ResetPasswordForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!token) {
      setError("রিসেট লিংকটি সঠিক নয়। নতুন করে রিসেট লিংক নিন।");
      return;
    }

    if (password.length < 8) {
      setError("পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে");
      return;
    }

    if (password !== confirmPassword) {
      setError("পাসওয়ার্ড দুটি মিলছে না");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await resetPassword({ token, password });
      toast.success(response.message || "পাসওয়ার্ড রিসেট হয়েছে", {
        position: "top-right",
      });
      router.push("/login");
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "পাসওয়ার্ড রিসেট করতে সমস্যা হচ্ছে। আবার চেষ্টা করুন।";
      setError(message);
      toast.error(message, { position: "top-right" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden border-none p-0 shadow-xl">
        <CardContent className="grid p-0 md:grid-cols-2">
          <form onSubmit={onSubmit} className="flex flex-col justify-center bg-card p-6 md:p-12">
            <FieldGroup>
              <div className="mb-2 flex flex-col items-center gap-1.5 text-center">
                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  নতুন পাসওয়ার্ড
                </h1>
                <p className="text-sm text-muted-foreground">
                  আপনার অ্যাকাউন্টের জন্য নতুন পাসওয়ার্ড সেট করুন
                </p>
              </div>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-center text-sm font-medium text-red-600 dark:border-red-900 dark:bg-red-950/30">
                  {error}
                </div>
              )}

              {!token && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-center text-sm font-medium text-amber-700">
                  রিসেট token পাওয়া যায়নি। অনুগ্রহ করে নতুন রিসেট লিংক নিন।
                </div>
              )}

              <Field>
                <FieldLabel htmlFor="password">নতুন পাসওয়ার্ড</FieldLabel>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="কমপক্ষে ৮ অক্ষর"
                    autoComplete="new-password"
                    className="pr-10"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground transition-colors hover:text-foreground"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>

              <Field>
                <FieldLabel htmlFor="confirmPassword">পাসওয়ার্ড নিশ্চিত করুন</FieldLabel>
                <Input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="আবার পাসওয়ার্ড দিন"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
              </Field>

              <Field>
                <Button
                  type="submit"
                  disabled={isSubmitting || !token}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 bg-primary py-4 font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isSubmitting ? "সেভ হচ্ছে..." : "পাসওয়ার্ড সেভ করুন"}
                </Button>
              </Field>

              <FieldDescription className="text-center text-sm">
                নতুন লিংক দরকার?{" "}
                <Link href="/forgot-password" className="font-semibold text-primary hover:underline">
                  রিসেট লিংক নিন
                </Link>
              </FieldDescription>
            </FieldGroup>
          </form>

          <div className="relative hidden items-center justify-center bg-accent/50 p-8 text-center dark:bg-slate-900/60 md:flex">
            <div className="flex max-w-md flex-col items-center space-y-6">
              <SiteLogo
                width={80}
                height={80}
              />
              <h2 className="text-sm font-bold tracking-tight text-foreground sm:text-xl">
                আপনার অ্যাকাউন্ট নিরাপদ রাখুন
                <span className="mt-1 block text-primary">শক্তিশালী পাসওয়ার্ড ব্যবহার করুন</span>
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                পাসওয়ার্ড পরিবর্তনের পরে পুরোনো সেশন বন্ধ হয়ে যাবে, তাই নতুন পাসওয়ার্ড দিয়ে লগইন করুন।
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
