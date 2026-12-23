"use client";

import * as React from "react";

/** Supported workspace roles for demoing Citizen, Field Technician, and Admin views. */
export type UserRole = "Citizen" | "Technician" | "Admin";

const STORAGE_KEY = "ecotrack-role";
const EVENT_NAME = "ecotrack-role-change";

// Subscribe to both cross-tab storage events and same-tab custom role change events
function subscribeRole(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT_NAME, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT_NAME, callback);
  };
}

function getRoleSnapshot(): UserRole {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved === "Admin" || saved === "Technician" || saved === "Citizen") {
    return saved;
  }
  return "Citizen";
}

function getServerRoleSnapshot(): UserRole {
  return "Citizen";
}

export function setStoredRole(role: UserRole) {
  window.localStorage.setItem(STORAGE_KEY, role);
  window.dispatchEvent(new Event(EVENT_NAME));
}

export function useUserRole() {
  const role = React.useSyncExternalStore(
    subscribeRole,
    getRoleSnapshot,
    getServerRoleSnapshot
  );

  return {
    role,
    setRole: setStoredRole,
  };
}
