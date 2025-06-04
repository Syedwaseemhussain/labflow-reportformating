// src/common/interfaces/authenticated-user.interface.ts

import { UserDocument } from '@modules/user-management/users/schemas/user.schema';

export interface AuthenticatedUser extends UserDocument {
  labId: string;
  labName?: string;
  labShortCode: string; // ✅ Add this for full typing
}

