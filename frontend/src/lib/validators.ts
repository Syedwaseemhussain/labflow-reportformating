// src/lib/validators.ts

export const validateMobile = (number: string) => {
  return /^03[0-9]{9}$/.test(number);
};

export function formatCnic(value: string) {
  // Only allow digits and limit length
  let digits = value.replace(/\D/g, '').slice(0, 13);
  // Format as 12345-1234567-1
  if (digits.length > 5 && digits.length <= 12)
    return `${digits.slice(0,5)}-${digits.slice(5,12)}${digits.length > 12 ? '-' + digits.slice(12) : ''}`;
  if (digits.length > 12)
    return `${digits.slice(0,5)}-${digits.slice(5,12)}-${digits.slice(12)}`;
  if (digits.length > 5)
    return `${digits.slice(0,5)}-${digits.slice(5)}`;
  return digits;
}

