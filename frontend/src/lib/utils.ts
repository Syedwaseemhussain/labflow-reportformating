// src/lib/utils.ts

import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;

  return function (this: any, ...args: Parameters<T>) {
    const context = this;

    if (timeout) clearTimeout(timeout);

    timeout = setTimeout(() => {
      func.apply(context, args);
    }, wait);
  };
}


// ✅ Helper: normalize to Date
function toDate(value?: string | Date): Date | null {
  if (!value) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

// ✅ Age label from DOB (works for Date or ISO string)
export function calculateAge(dobInput?: string | Date): string {
  const dob = toDate(dobInput);
  if (!dob) return "-";

  const today = new Date();
  let years = today.getFullYear() - dob.getFullYear();
  let months = today.getMonth() - dob.getMonth();
  let days = today.getDate() - dob.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonth = new Date(today.getFullYear(), today.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years > 0) return `${years} year${years > 1 ? "s" : ""}`;
  if (months > 0) {
    return `${months} month${months > 1 ? "s" : ""}${days > 0 ? ` ${days} day${days > 1 ? "s" : ""}` : ""
      }`;
  }
  if (days > 0) return `${days} day${days > 1 ? "s" : ""}`;
  return "Newborn";
}
// ✅ Convert age to approximate DOB
// utils.ts
export function birthYearFromAge(ageYears: number): number {
  const now = new Date();
  const safeYears = Math.max(0, Math.floor(ageYears || 0)); // 2.9 -> 2
  return now.getFullYear() - safeYears;
}


// ✅ Get numeric years/months from DOB
export function ageFromDob(dobInput: string | Date): { years: number; months: number } {
  const dob = toDate(dobInput) ?? new Date();
  const now = new Date();

  let years = now.getFullYear() - dob.getFullYear();
  let months = now.getMonth() - dob.getMonth();

  if (now.getDate() < dob.getDate()) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) {
    years = 0;
    months = 0;
  }
  return { years, months };
}

// ✅ Compute approximate DOB from age (timezone-safe, noon UTC)
export function dobFromAge(years = 0, months = 0, days = 0): Date {
  const now = new Date();
  return new Date(
    Date.UTC(
      now.getFullYear() - years,
      now.getMonth() - months,
      now.getDate() - days,
      12
    )
  );
}

// ✅ Normalize DOB from various formats (string, Date, {$date})
export function normalizeDob(dob: any): Date | undefined {
  if (!dob) return undefined;
  if (dob instanceof Date) return isNaN(dob.getTime()) ? undefined : dob;
  if (typeof dob === "string") {
    const dt = new Date(dob);
    return isNaN(dt.getTime()) ? undefined : dt;
  }
  if (typeof dob === "object" && "$date" in dob) {
    const dt = new Date(dob.$date);
    return isNaN(dt.getTime()) ? undefined : dt;
  }
  return undefined;
}

// ✅ Centralized patient age label (handles DOB + birthYear fallback)
export function getPatientAgeLabel(patient?: { dateOfBirth?: any; birthYear?: number } | null): string {
  if (!patient) return "N/A";
  const dob = normalizeDob(patient.dateOfBirth);
  if (dob) return calculateAge(dob);
  if (typeof patient.birthYear === "number" && patient.birthYear > 0) {
    const years = new Date().getFullYear() - patient.birthYear;
    return `${years} ${years === 1 ? "year" : "years"}`;
  }
  return "N/A";
}



// ✅ CNIC formatter
export const formatCnic = (value: string): string => {


  const cleaned = value.replace(/\D/g, "");
  const part1 = cleaned.slice(0, 5);
  const part2 = cleaned.slice(5, 12);
  const part3 = cleaned.slice(12, 13);
  let result = part1;
  if (part2) result += "-" + part2;
  if (part3) result += "-" + part3;
  return result;
};

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);
}



