import { ClientLayout } from "@/components/client-layout";
import { AuthGuard } from "@/lib/auth/auth-guard";
import type React from "react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <ClientLayout>{children}</ClientLayout>
    </AuthGuard>
  );
}
