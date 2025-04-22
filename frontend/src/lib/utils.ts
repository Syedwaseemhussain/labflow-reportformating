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


// ✅ Age calculator
export const calculateAge = (dob: string | Date) => {
  const dateObj = typeof dob === "string" ? new Date(dob) : dob;
  const today = new Date();
  let age = today.getFullYear() - dateObj.getFullYear();
  const m = today.getMonth() - dateObj.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dateObj.getDate())) {
    age--;
  }
  return age;
};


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



