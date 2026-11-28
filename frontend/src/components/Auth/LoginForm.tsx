"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useForm, type Resolver } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { googleLoginUser, loginUser } from "@/services/auth.service";
import { cn } from "@/lib/utils";
import { setStoredAuthUser } from "@/lib/auth-storage";
import { renderGoogleSignInButton } from "@/lib/google-identity";
import SiteLogo from "@/components/Share/SiteLogo";

const loginSchema = z.object({
  email: z.string({ error: "ইমেইল অবশ্যই দিতে হবে" }).trim().email("সঠিক ইমেইল দিন"),
  password: z
    .string({ error: "পাসওয়ার্ড অবশ্যই দিতে হবে" })
    .min(8, "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const createZodResolver = <TFieldValues extends LoginFormValues>(
  schema: typeof loginSchema,
): Resolver<TFieldValues> => {
  return async (values) => {
    const parsed = schema.safeParse(values);

    if (parsed.success) {
      return {
        values: parsed.data as TFieldValues,
        errors: {},
      };
    }

    const fieldErrors: Record<string, { type: string; message: string }> = {};

    parsed.error.issues.forEach((issue) => {
      const fieldName = issue.path[0];

      if (typeof fieldName === "string" && !fieldErrors[fieldName]) {
        fieldErrors[fieldName] = {
          type: "manual",
          message: issue.message,
        };
      }
    });

    return {
      values: {} as TFieldValues,
      errors: fieldErrors as never,
    };
  };
};

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const googleButtonRef = useRef<HTMLDivElement>(null);

  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<LoginFormValues>({
    resolver: createZodResolver(loginSchema),
    mode: "onTouched",
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setLoading(true);
    setError("");

    try {
      const response = await loginUser({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });

      if (response.data?.user) {
        setStoredAuthUser(response.data.user);
      }

      toast.success("Login successful!", { position: "top-right" });
      reset();
      router.push("/");
    } catch (err) {
      const message = err instanceof Error ? err.message : "লগইন করতে সমস্যা হচ্ছে। আবার চেষ্টা করুন।";
      setError(message);
      toast.error(message, { position: "top-right" });
    } finally {
      setLoading(false);
    }
  };

  const onGoogleLogin = useCallback(async (credential: string) => {
    setLoading(true);
    setError("");

    try {
      const response = await googleLoginUser({ credential });
      if (response.data?.user) {
        setStoredAuthUser(response.data.user);
      }
      toast.success("Google login successful!", { position: "top-right" });
      router.push("/");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Google লগইন করতে সমস্যা হচ্ছে। আবার চেষ্টা করুন।";
      setError(message);
      toast.error(message, { position: "top-right" });
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!clientId || !googleButtonRef.current) return;
    let cancelled = false;

    void renderGoogleSignInButton({
      clientId,
      element: googleButtonRef.current,
      onCredential: (credential) => {
        if (!cancelled) {
          void onGoogleLogin(credential);
        }
      },
      options: {
        theme: "outline",
        size: "large",
        width: String(Math.min(400, Math.floor(googleButtonRef.current.clientWidth || 400))),
        text: "signin_with",
        shape: "rectangular",
      },
    });

    return () => {
      cancelled = true;
    };
  }, [onGoogleLogin]);

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden border-none p-0 shadow-xl">
        <CardContent className="grid p-0 md:grid-cols-2">
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col justify-center bg-card p-6 md:p-12"
          >
            <FieldGroup>
              <div className="mb-2 flex flex-col items-center gap-1.5 text-center">
                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  স্বাগতম!
                </h1>
                <p className="text-sm text-muted-foreground">
                  আপনার অ্যাকাউন্টে লগইন করে সেরা গিফট নির্বাচন করুন
                </p>
              </div>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-center text-sm font-medium text-red-500 dark:border-red-900 dark:bg-red-950/30">
                  {error}
                </div>
              )}

              <Field>
                <FieldLabel htmlFor="email">ইমেইল ঠিকানা</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  placeholder="আপনার ইমেইল লিখুন"
                  autoComplete="email"
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-sm text-red-500">{errors.email.message}</p>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="password">পাসওয়ার্ড</FieldLabel>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="আপনার পাসওয়ার্ড দিন"
                    autoComplete="current-password"
                    className="pr-10"
                    {...register("password")}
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
                {errors.password && (
                  <p className="text-sm text-red-500">{errors.password.message}</p>
                )}
              </Field>

              <div className="flex items-center justify-between text-sm">
                <label className="flex cursor-pointer items-center gap-2 text-muted-foreground transition-colors hover:text-foreground">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-input text-primary focus:ring-primary"
                  />
                  মনে রাখুন
                </label>
                <Link href="/forgot-password" className="text-sm font-medium text-primary hover:underline">
                  পাসওয়ার্ড ভুলে গেছেন?
                </Link>
              </div>

              <Field>
                <Button
                  type="submit"
                  disabled={loading}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 bg-primary py-4 font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading ? "লগইন হচ্ছে..." : "লগইন করুন"}
                </Button>
              </Field>

              <FieldSeparator className="my-2">
                অথবা অন্যভাবে প্রবেশ করুন
              </FieldSeparator>

              <Field>
                <div
                  ref={googleButtonRef}
                  className="flex w-full min-w-0 justify-center overflow-hidden"
                />
              </Field>

              <FieldDescription className="text-center text-sm">
                নতুন একাউন্ট খুলতে চান?{" "}
                <Link href="/registration" className="font-semibold text-primary hover:underline">
                  রেজিস্ট্রেশন করুন
                </Link>
              </FieldDescription>
            </FieldGroup>
          </form>

          <div className="relative hidden flex-col items-center justify-center bg-accent/50 p-8 text-center md:flex dark:bg-slate-900/60">
            <div className="flex max-w-md flex-col items-center space-y-6">
              <SiteLogo
                width={80}
                height={80}
              />

              <div className="space-y-2">
                <h2 className="text-sm font-bold tracking-tight text-foreground sm:text-xl">
                  প্রিয়জনের জন্য মনে রাখার মতো{" "}
                  <span className="mt-1 block text-primary">উপহার খুঁজছেন?</span>
                </h2>
              </div>

              <p className="text-sm leading-relaxed text-muted-foreground">
                Shop Flow-এ পাবেন যত্ন নিয়ে বাছাই করা, প্রিমিয়াম
                কোয়ালিটির গিফট আইটেম, আপনার প্রতিটি বিশেষ মুহূর্ত ও উপলক্ষকে
                স্মরণীয় করে রাখতে।
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
