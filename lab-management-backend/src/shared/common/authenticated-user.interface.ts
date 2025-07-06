// src/shared/common/interfaces/authenticated-user.interface.ts

export interface AuthenticatedUser {
  _id: string;          // ✅ String, not ObjectId
  email: string;
  role: string;
  permissions: string[];
  labId: string;
  labName: string;
  labShortCode: string;
}
