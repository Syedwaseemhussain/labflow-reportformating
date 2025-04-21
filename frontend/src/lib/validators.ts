// src/lib/validators.ts

export const validateMobile = (number: string) => {
  return /^03[0-9]{9}$/.test(number);
};

export const formatCnic = (cnic: string) => {
  return cnic
    .replace(/\D/g, "")
    .replace(/^(\d{5})(\d{7})(\d{1})$/, "$1-$2-$3")
    .slice(0, 15);
};
