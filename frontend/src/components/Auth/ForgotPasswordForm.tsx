"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { forgotPassword } from "@/services/auth.service";
import { cn } from "@/lib/utils";
import SiteLogo from "@/components/Share/SiteLogo";

export default function ForgotPasswordForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [warning, setWarning] = useState("");

  const getEmailTypoSuggestion = (value: string) => {
    const typoDomains: Record<string, string> = {
      "gamil.com": "gmail.com",
      "gmai.com": "gmail.com",
      "gmil.com": "gmail.com",
      "gnail.com": "gmail.com",
    };
    const [name, domain] = value.split("@");
    const suggestion = typoDomains[domain];

    return name && suggestion ? `${name}@${suggestion}` : "";
  };

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      toast.error("ইমেইল ঠিকানা দিন", { position: "top-right" });
      return;
    }

    setIsSubmitting(true);
    setMessage("");
    setWarning("");

    const suggestedEmail = getEmailTypoSuggestion(normalizedEmail);
    if (suggestedEmail) {
      setWarning(`ইমেইলটি কি ${suggestedEmail} হবে? ঠিক করে আবার চেষ্টা করুন।`);
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await forgotPassword({ email: normalizedEmail });
      setMessage(response.message || "পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে।");
      toast.success("আপনার ইমেইল চেক করুন", { position: "top-right" });
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "রিসেট লিংক পাঠাতে সমস্যা হচ্ছে। আবার চেষ্টা করুন।";
      toast.error(errorMessage, { position: "top-right" });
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
                  পাসওয়ার্ড ভুলে গেছেন?
                </h1>
                <p className="text-sm text-muted-foreground">
                  আপনার ইমেইল দিলে আমরা পাসওয়ার্ড রিসেট লিংক পাঠাবো
                </p>
              </div>

              {message && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-center text-sm font-medium text-emerald-700">
                  <MailCheck className="mx-auto mb-2 h-5 w-5" />
                  {message}
                </div>
              )}

              {warning && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-center text-sm font-medium text-amber-700">
                  <AlertCircle className="mx-auto mb-2 h-5 w-5" />
                  {warning}
                </div>
              )}

              <Field>
                <FieldLabel htmlFor="email">ইমেইল ঠিকানা</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  placeholder="আপনার ইমেইল লিখুন"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </Field>

              <Field>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 bg-primary py-4 font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isSubmitting ? "পাঠানো হচ্ছে..." : "রিসেট লিংক পাঠান"}
                </Button>
              </Field>
<FieldDescription className="text-center text-sm">
                পাসওয়ার্ড মনে আছে?{" "}
                <Link href="/login" className="font-semibold text-primary hover:underline">
                  লগইন করুন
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
                নিরাপদে অ্যাকাউন্টে ফিরে আসুন
                <span className="mt-1 block text-primary">নতুন পাসওয়ার্ড সেট করুন</span>
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                রিসেট লিংক সীমিত সময়ের জন্য কাজ করবে। নতুন পাসওয়ার্ড দেওয়ার পর আবার লগইন করুন।
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
