import { Suspense } from "react";
import type { Metadata } from "next";
import { LogIn } from "lucide-react";
import { AuthCard } from "../auth-card";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Login" };

export default function LoginPage() {
  return (
    <AuthCard icon={LogIn} title="Welcome back" subtitle="Sign in to continue to your account">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthCard>
  );
}
