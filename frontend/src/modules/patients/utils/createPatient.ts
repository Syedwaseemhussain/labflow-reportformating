// src/api/patients/createPatient.ts
// src/api/patients/createPatient.ts
import { apiClient } from "@/lib/api";

type Patient = {
  _id: string;
  fullName: string;
  // ...baqi fields
};

type RawResponse =
  | { patient: Patient; loginPassword?: string }
  | (Patient & { loginPassword?: string });

export async function createPatient(
  data: any,
  token: string,
) {
  const { data: res } = await apiClient.post<RawResponse>("/patients", data, {
    headers: { Authorization: `Bearer ${token}` },
  });

  // ✅ Normalize response
  const patient = (res as any)?.patient ?? res;
  const loginPassword = (res as any)?.loginPassword;

  return { patient: patient as Patient, loginPassword: loginPassword as string | undefined };
}

