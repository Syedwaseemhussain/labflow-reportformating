export interface PatientReferral {
  name: string;
  testType: string;
  date: string;
}

export interface DoctorReferral {
  _id?: string; // comes from MongoDB
  doctorName: string;
  specialization: string;
  contact: string;
  hospital: string;
  commission: number;
  totalReferrals?: number;
  patients?: PatientReferral[];
}
