// src/constants/rolePermissions.ts

export const rolePermissions = {
  receptionist: [
    "dashboard",
    "patients",
    "reports",
  ],
  technician: [
    "dashboard",
    "tests",
  ],
  doctor: [
      "dashboard",
      "reports",
      "patients",
  ],
  manager: [
    "dashboard",
    "tests",
    "testCreation",
    "reports",
    "patients",
    "finance",
    "doctorReferrals",
    "settings",
  ],
  owner: [
    "dashboard",
    "tests",
    "testCreation",
    "reports",
    "patients",
    "finance",
    "doctorReferrals",
    "userManagement",
    "settings",
  ],
  // Custom roles will dynamically map here later
};