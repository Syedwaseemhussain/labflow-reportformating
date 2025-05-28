// lib/api/uploads.ts

import { apiClient } from "@/lib/api";

/**
 * Uploads radiology attachments and returns the uploaded file URLs.
 * @param files File[] - array of files (images or pdfs)
 * @param patientId string - patientId
 * @param testName string - test name
 * @returns Promise<{attachments: {url: string, type: string, name: string}[]}>
 */
export async function uploadRadiologyAttachments(
  files: File[],
  patientId: string,
  testName: string
) {
  const formData = new FormData();
  files.forEach((file) => formData.append("attachments", file));
  formData.append("patientId", patientId);
  formData.append("testName", testName);


  // Note: withCredentials if your backend is using cookies (optional)
  const res = await apiClient.post("/upload/radiology-imagery", formData);
  return res.data; // { attachments: [{ url, type, name }, ...] }
}
