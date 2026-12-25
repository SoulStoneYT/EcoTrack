"use client";

import * as React from "react";
import { createClient } from "@/backend/supabase/client";

/** Supported database-backed roles stored in public.profiles.role. */
export type UserRole = "Citizen" | "Technician" | "Admin";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  language: "English" | "हिन्दी" | "मराठी";
}

interface AuthSnapshot {
  role: UserRole;
  profile: UserProfile | null;
  loading: boolean;
}

const DEFAULT_SNAPSHOT: AuthSnapshot = {
  role: "Citizen",
  profile: null,
  loading: true,
};

let currentSnapshot: AuthSnapshot = DEFAULT_SNAPSHOT;
const listeners = new Set<() => void>();
let initialized = false;

function emit(next: AuthSnapshot) {
  currentSnapshot = next;
  listeners.forEach((cb) => cb());
}

async function fetchProfileSnapshot() {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      emit({ role: "Citizen", profile: null, loading: false });
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, email, full_name, role, language")
      .eq("id", user.id)
      .single();

    if (!profile) {
      emit({
        role: "Citizen",
        profile: {
          id: user.id,
          email: user.email ?? "",
          full_name: "",
          role: "Citizen",
          language: "English",
        },
        loading: false,
      });
      return;
    }

    emit({
      role: (profile.role as UserRole) ?? "Citizen",
      profile: profile as UserProfile,
      loading: false,
    });
  } catch {
    emit({ role: "Citizen", profile: null, loading: false });
  }
}

function ensureAuthSubscription() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  void fetchProfileSnapshot();

  try {
    const supabase = createClient();
    supabase.auth.onAuthStateChange(() => {
      void fetchProfileSnapshot();
    });
  } catch {
    emit({ role: "Citizen", profile: null, loading: false });
  }
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  ensureAuthSubscription();
  return () => {
    listeners.delete(callback);
  };
}

function getSnapshot() {
  return currentSnapshot;
}

function getServerSnapshot(): AuthSnapshot {
  return DEFAULT_SNAPSHOT;
}

export async function refreshUserRole() {
  await fetchProfileSnapshot();
}

export async function signOutUser() {
  const supabase = createClient();
  await supabase.auth.signOut();
  emit({ role: "Citizen", profile: null, loading: false });
}

export async function signOutAllDevices() {
  const supabase = createClient();
  await supabase.auth.signOut({ scope: "global" });
  emit({ role: "Citizen", profile: null, loading: false });
}

export function useUserRole() {
  const snapshot = React.useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  return {
    role: snapshot.role,
    profile: snapshot.profile,
    loading: snapshot.loading,
    refresh: refreshUserRole,
    signOut: signOutUser,
    signOutAll: signOutAllDevices,
  };
}
