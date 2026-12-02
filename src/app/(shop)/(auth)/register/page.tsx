import { Suspense } from "react";
import type { Metadata } from "next";
import { UserPlus } from "lucide-react";
import { AuthCard } from "../auth-card";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Register" };

export default function RegisterPage() {
  return (
    <AuthCard icon={UserPlus} title="Create your account" subtitle="Join us and start shopping in minutes">
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthCard>
  );
}
