import { AdminAuthGate } from "@/frontend/components/domain/AdminAuthGate";

export const instant = false;

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminAuthGate>{children}</AdminAuthGate>;
}
