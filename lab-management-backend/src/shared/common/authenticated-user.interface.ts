// src/shared/common/interfaces/authenticated-user.interface.ts

export interface AuthenticatedUser {
  _id: string;          // ✅ String, not ObjectId
  id: string;
  email: string;
  sessionType: 'superadmin' | 'lab' | 'patient';
  labId: string;
  labName: string;
  labShortCode: string;
}
