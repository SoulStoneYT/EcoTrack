/**
 * Shared password strength evaluation utility for EcoTrack auth forms
 * (Sign Up, Reset Password, Change Password).
 * Mirror these rules inside Supabase Dashboard -> Authentication -> Password Settings.
 */

export interface PasswordRules {
  length: boolean;
  upper: boolean;
  lower: boolean;
  number: boolean;
  special: boolean;
}

export type PasswordStrengthLabel =
  | "Empty"
  | "Weak"
  | "Fair"
  | "Good"
  | "Strong";

export interface PasswordEvaluation {
  score: 0 | 1 | 2 | 3 | 4;
  label: PasswordStrengthLabel;
  metCount: number;
  rules: PasswordRules;
  isStrong: boolean;
}

export const PASSWORD_RULE_LABELS: { key: keyof PasswordRules; label: string }[] = [
  { key: "length", label: "At least 8 characters" },
  { key: "upper", label: "Uppercase letter (A–Z)" },
  { key: "lower", label: "Lowercase letter (a–z)" },
  { key: "number", label: "Number (0–9)" },
  { key: "special", label: "Special character (!@#$…)" },
];

export function evaluatePassword(password: string): PasswordEvaluation {
  const rules: PasswordRules = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };

  const metCount = Object.values(rules).filter(Boolean).length;
  const isStrong = metCount === 5;

  if (password.length === 0) {
    return { score: 0, label: "Empty", metCount: 0, rules, isStrong: false };
  }

  let score: 1 | 2 | 3 | 4;
  let label: PasswordStrengthLabel;

  if (metCount <= 2) {
    score = 1;
    label = "Weak";
  } else if (metCount === 3) {
    score = 2;
    label = "Fair";
  } else if (metCount === 4) {
    score = 3;
    label = "Good";
  } else {
    score = 4;
    label = "Strong";
  }

  return { score, label, metCount, rules, isStrong };
}
