import { BillingCycle, BillingPlan, BillingStatus } from '@labflow-admin/labflow-billing/enums/billing.enums';
import { BillingDocument } from '@/labflow-admin/labflow-billing/schema/billing.schema';


/**
 * Generate unique invoice number
 * Format: LABF-YYYYMM-XXXXX
 */
export const generateInvoiceNumber = async (billingModel): Promise<string> => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');

  // Count existing invoices for this month
  const count = await billingModel.countDocuments({
    invoiceNumber: new RegExp(`LABF-${year}${month}`),
  });

  return `LABF-${year}${month}-${String(count + 1).padStart(4, '0')}`;
};


/**
 * Calculate next billing date based on billing cycle
 */
export const calculateNextBillingDate = (billingCycle: BillingCycle, fromDate?: Date): Date => {
  const baseDate = fromDate || new Date();
  const nextDate = new Date(baseDate);

  switch (billingCycle) {
    case BillingCycle.MONTHLY:
      nextDate.setMonth(nextDate.getMonth() + 1);
      break;
    case BillingCycle.QUARTERLY:
      nextDate.setMonth(nextDate.getMonth() + 3);
      break;
    case BillingCycle.YEARLY:
      nextDate.setFullYear(nextDate.getFullYear() + 1);
      break;
    default:
      nextDate.setMonth(nextDate.getMonth() + 1);
  }

  return nextDate;
};

/**
 * Format currency for display
 */
export const formatCurrency = (amount: number, currency: string = 'USD', locale: string = 'en-US'): string => {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
  }).format(amount);
};

/**
 * Generate lab code from lab name
 */
export const generateLabCode = (labName: string): string => {
  const namePart = labName
    .substring(0, 3)
    .toUpperCase()
    .replace(/[^A-Z]/g, 'A'); // Replace non-alphabet with A

  const randomNum = Math.floor(1000 + Math.random() * 9000);
  const timestamp = Date.now().toString().slice(-4);

  return `LAB${namePart}${randomNum}${timestamp}`;
};

/**
 * Validate lab code format
 */
export const validateLabCode = (labCode: string): boolean => {
  const labCodeRegex = /^LAB[A-Z]{3}\d{8}$/;
  return labCodeRegex.test(labCode);
};

/**
 * Calculate trial end date (default 30 days)
 */
export const calculateTrialEndDate = (joinDate: Date, trialDays: number = 30): Date => {
  const trialEnds = new Date(joinDate);
  trialEnds.setDate(trialEnds.getDate() + trialDays);
  return trialEnds;
};

/**
 * Check if trial has expired
 */
export const isTrialExpired = (trialEndsAt: Date): boolean => {
  return new Date() > trialEndsAt;
};

/**
 * Calculate days until due date
 */
export const daysUntilDue = (dueDate: Date): number => {
  const today = new Date();
  const due = new Date(dueDate);
  const diffTime = due.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

/**
 * Calculate total amount including tax and discount
 */
export const calculateTotalAmount = (
  amount: number,
  taxAmount: number = 0,
  discountAmount: number = 0
): number => {
  return amount + taxAmount - discountAmount;
};

/**
 * Determine billing status based on payment and dates
 */
export const determineBillingStatus = (
  currentStatus: BillingStatus,
  nextBillingDate: Date,
  plan: BillingPlan,
  trialEndsAt?: Date
): BillingStatus => {
  const now = new Date();

  // Handle trial expiration: change status from Active to Pending if expired
  if (plan === BillingPlan.TRIAL && trialEndsAt && now > trialEndsAt) {
    return BillingStatus.PENDING;
  }

  // If payment overdue
  if (currentStatus === BillingStatus.PAID && now > nextBillingDate) {
    return BillingStatus.OVERDUE;
  }

  return currentStatus;
};

/**
 * Generate payment reminder message
 */
export const generatePaymentReminder = (
  labName: string,
  amount: number,
  dueDate: Date,
  daysUntilDue: number
): string => {
  const formattedAmount = formatCurrency(amount);
  const dueDateFormatted = dueDate.toLocaleDateString();

  if (daysUntilDue > 0) {
    return `Reminder: Payment of ${formattedAmount} for ${labName} is due in ${daysUntilDue} days (${dueDateFormatted}).`;
  } else if (daysUntilDue === 0) {
    return `URGENT: Payment of ${formattedAmount} for ${labName} is due today!`;
  } else {
    return `OVERDUE: Payment of ${formattedAmount} for ${labName} was due ${Math.abs(daysUntilDue)} days ago. Please pay immediately.`;
  }
};

/**
 * Format date for display
 */
export const formatDate = (date: Date, format: string = 'en-US'): string => {
  return new Date(date).toLocaleDateString(format);
};

/**
 * Generate CSV data for billing records
 */
export const generateBillingCSV = (billingRecords: any[]): string => {
  if (!billingRecords.length) return '';

  const headers = [
    'Invoice Number',
    'Lab Name',
    'Lab Code',
    'Plan',
    'Billing Cycle',
    'Amount',
    'Status',
    'Next Billing Date',
    'Last Payment Date',
    'Join Date'
  ];

  const rows = billingRecords.map(record => [
    record.invoiceNumber,
    record.labName,
    record.labShortCode,
    record.plan,
    record.billingCycle,
    formatCurrency(record.amount),
    record.status,
    formatDate(record.nextBillingDate),
    record.lastPaymentDate ? formatDate(record.lastPaymentDate) : 'N/A',
    formatDate(record.joinDate)
  ]);

  return [headers, ...rows]
    .map(row => row.map(field => `"${field}"`).join(','))
    .join('\n');
};

/**
 * Calculate prorated amount for mid-cycle upgrades/downgrades
 */
export const calculateProratedAmount = (
  currentPlanAmount: number,
  newPlanAmount: number,
  daysRemainingInCycle: number,
  totalDaysInCycle: number
): number => {
  const dailyRateCurrent = currentPlanAmount / totalDaysInCycle;
  const dailyRateNew = newPlanAmount / totalDaysInCycle;
  const proratedDifference = (dailyRateNew - dailyRateCurrent) * daysRemainingInCycle;

  return Math.max(0, proratedDifference);
};

/**
 * Validate email format
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Generate random password for new users
 */
export const generateRandomPassword = (length: number = 12): string => {
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  let password = '';

  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * charset.length);
    password += charset[randomIndex];
  }

  return password;
};

/**
 * Sanitize string for database queries
 */
export const sanitizeString = (input: string): string => {
  return input.replace(/[<>&"']/g, '');
};

/**
 * Convert object to query string for URLs
 */
export const objectToQueryString = (params: Record<string, any>): string => {
  return Object.keys(params)
    .filter(key => params[key] !== undefined && params[key] !== null)
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
    .join('&');
};

/**
 * Debounce function for search inputs
 */
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout;

  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

/**
 * Deep clone object
 */
export const deepClone = <T>(obj: T): T => {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime()) as unknown as T;
  if (obj instanceof Array) return obj.map(item => deepClone(item)) as unknown as T;

  const cloned = {} as T;
  for (const key in obj) {
    if (obj.hasOwnProperty(key)) {
      cloned[key] = deepClone(obj[key]);
    }
  }

  return cloned;
};

/**
 * Get human-readable time difference
 */
export const getTimeDifference = (date: Date): string => {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  if (diffDays > 0) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  if (diffHours > 0) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffMinutes > 0) return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
  return 'Just now';
};

// Export all helpers
export default {
  generateInvoiceNumber,
  calculateNextBillingDate,
  formatCurrency,
  generateLabCode,
  validateLabCode,
  calculateTrialEndDate,
  isTrialExpired,
  daysUntilDue,
  calculateTotalAmount,
  determineBillingStatus,
  generatePaymentReminder,
  formatDate,
  generateBillingCSV,
  calculateProratedAmount,
  isValidEmail,
  generateRandomPassword,
  sanitizeString,
  objectToQueryString,
  debounce,
  deepClone,
  getTimeDifference,
};