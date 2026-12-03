import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/LoginForm";

export const metadata: Metadata = {
  title: "Staff Login",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="text-sm text-[#6E5547]">Loading staff login...</div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
