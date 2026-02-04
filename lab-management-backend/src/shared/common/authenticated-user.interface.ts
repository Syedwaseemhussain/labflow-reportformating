// src/shared/common/interfaces/authenticated-user.interface.ts

export interface AuthenticatedUser {
  _id: string;
  id: string;

  email?: string;        // ✅ optional
  sessionType: 'superadmin' | 'lab' | 'patient';

  labId?: string | null;
  labName?: string | null;
  labShortCode?: string | null;
}

