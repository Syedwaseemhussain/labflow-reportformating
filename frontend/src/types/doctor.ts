export interface PatientReferral {
  patient: any;
  test: any;
  testName: string;
  patientName: string;
  visitDate: string;
  price: number;
  commissionEarned: number;
}

export interface DoctorReferral {
  _id?: string;
  id?: string;
  doctorId?: string;
  doctorName: string;
  specialization: string;
  mobile_number: string;
  hospital: string;
  commission: number;
  totalReferrals?: number;
  totalPatients: number;
  totalCommissionEarned?: number;
  totalCommissionPaid?: number;
  pendingAmount?: number;
  patients?: PatientReferral[];
  payments?: any[];
}
