// Billing Plans supported by the system
export enum BillingPlan {
  TRIAL = 'Trial',
  BASIC = 'Basic',
  STANDARD = 'Standard',
  PREMIUM = 'Premium',
  ENTERPRISE = 'Enterprise',
}

// Supported billing cycles
export enum BillingCycle {
  MONTHLY = 'Monthly',
  QUARTERLY = 'Quarterly',
  HalfYearly = 'HalfYearly',
  YEARLY = 'Yearly',
}

export enum BillingStatus {
  ACTIVE = 'Active',
  PAID = 'Paid',
  OVERDUE = 'Overdue',
  PENDING = 'Pending',
  CANCELLED = 'Cancelled',
  REFUNDED = 'Refunded',
  EXPIRED = 'Expired',
}


export const PLAN_PRICES: Record<BillingPlan, number> = {
  [BillingPlan.TRIAL]: 0,
  [BillingPlan.BASIC]: 2500,
  [BillingPlan.STANDARD]: 5000,
  [BillingPlan.PREMIUM]: 10000,
  [BillingPlan.ENTERPRISE]: 25000   // Add enterprise price
};

