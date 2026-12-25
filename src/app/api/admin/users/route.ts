import { NextResponse } from "next/server";
import { requireRole, type UserRole } from "@/backend/auth/session";
import { createClient } from "@/backend/supabase/server";

export async function GET(req: Request) {
  const guard = await requireRole(["Admin"]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim().toLowerCase();
  const roleFilter = (searchParams.get("role") ?? "").trim();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, language, created_at, updated_at")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const allUsers = data ?? [];
  const counts = {
    total: allUsers.length,
    admin: allUsers.filter((u) => u.role === "Admin").length,
    technician: allUsers.filter((u) => u.role === "Technician").length,
    citizen: allUsers.filter((u) => u.role === "Citizen").length,
  };

  const filtered = allUsers.filter((u) => {
    const matchesRole =
      !roleFilter || roleFilter === "All" || (u.role as UserRole) === roleFilter;
    const matchesQuery =
      !q ||
      (u.email ?? "").toLowerCase().includes(q) ||
      (u.full_name ?? "").toLowerCase().includes(q);
    return matchesRole && matchesQuery;
  });

  return NextResponse.json({
    users: filtered,
    counts,
    currentUserId: guard.auth.userId,
  });
}
