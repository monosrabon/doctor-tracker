"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Activity,
  BarChart3,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
} from "lucide-react";
import { authApi } from "@/services/api/auth";
import { ApiError } from "@/services/api/client";
import { queryKeys } from "@/queries/keys";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  function fillDemoCredentials() {
    setValue("email", "admin@doctrack.io", { shouldValidate: true });
    setValue("password", "Admin@123456", { shouldValidate: true });
    setServerError(null);
  }

  async function onSubmit(values: LoginFormValues) {
    try {
      setServerError(null);
      const res = await authApi.login(values);
      queryClient.setQueryData(queryKeys.auth.me, res.user);
      toast.success(`Welcome back, ${res.user.name}`);
      const callbackUrl = searchParams.get("callbackUrl");
      const safeTarget =
        callbackUrl && callbackUrl.startsWith("/") ? callbackUrl : "/dashboard";
      router.replace(safeTarget);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : "Unable to sign in. Please verify your credentials.";
      setServerError(message);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-12">
      {/* Left Marketing / Brand Showcase */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between bg-slate-900 p-12 text-white relative overflow-hidden">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-teal-500/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-12 h-96 w-96 rounded-full bg-sky-500/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-500 text-slate-950 shadow-lg">
            <Activity className="h-6 w-6 stroke-[2.5]" />
          </div>
          <div>
            <span className="block text-xl font-bold tracking-tight">
              DocTrack
            </span>
            <span className="block text-xs font-medium text-teal-400">
              Clinical Operations Platform
            </span>
          </div>
        </div>

        <div className="relative z-10 max-w-xl space-y-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-500/10 px-3.5 py-1.5 text-xs font-medium text-teal-300">
            <ShieldCheck className="h-4 w-4" />
            <span>Protected Administrative Workspace</span>
          </div>

          <h2 className="text-4xl font-bold leading-tight tracking-tight text-white">
            Orchestrate doctors, patient caseloads, and clinical analytics in
            one place.
          </h2>

          <p className="text-base leading-relaxed text-slate-300">
            Built for healthcare administrators who need sub-second search,
            indexed filtering across physician registries, and live caseload
            visibility.
          </p>

          <div className="grid grid-cols-3 gap-4 pt-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-4">
              <Stethoscope className="h-5 w-5 text-teal-400" />
              <p className="mt-3 text-sm font-semibold text-white">
                Doctor Directory
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Indexed search & specialty tracking
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-4">
              <Users className="h-5 w-5 text-sky-400" />
              <p className="mt-3 text-sm font-semibold text-white">
                Patient Registry
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Condition filters & doctor linkage
              </p>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-800/50 p-4">
              <BarChart3 className="h-5 w-5 text-emerald-400" />
              <p className="mt-3 text-sm font-semibold text-white">
                Live Insights
              </p>
              <p className="mt-1 text-xs text-slate-400">
                MongoDB aggregation trends
              </p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          DocTrack Clinical Admin • Role-verified access only
        </p>
      </div>

      {/* Right Login Form */}
      <div className="flex min-h-screen items-center justify-center p-6 sm:p-10 lg:col-span-6 xl:col-span-5">
        <div className="w-full max-w-md space-y-7">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-lg font-bold text-slate-900">
                DocTrack
              </span>
              <span className="block text-xs text-slate-500">
                Clinical Admin Portal
              </span>
            </div>
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Sign in to Admin Portal
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Authenticate to access doctors, patient records, and analytics.
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Work Email"
              type="email"
              autoComplete="email"
              placeholder="admin@doctrack.io"
              error={errors.email?.message}
              {...register("email")}
            />

            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••••••"
                error={errors.password?.message}
                className="pr-10"
                {...register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-[33px] text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              isLoading={isSubmitting}
            >
              <Lock className="h-4 w-4" />
              <span>Sign In to Portal</span>
            </Button>
          </form>

          {/* Demo Access Card for Evaluators */}
          <div className="rounded-2xl border border-teal-200/80 bg-teal-50/70 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-800">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Seeded Admin Credentials</span>
                </div>
                <p className="mt-1.5 font-mono text-xs text-slate-700">
                  Email: admin@doctrack.io
                </p>
                <p className="font-mono text-xs text-slate-700">
                  Pass: Admin@123456
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={fillDemoCredentials}
                className="border-teal-300 bg-white text-teal-800 hover:bg-teal-100"
              >
                Auto-fill
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading authentication...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
