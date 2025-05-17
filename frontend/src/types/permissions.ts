import { ALL_PERMISSIONS } from "@/constants/permissions";

export type Permission = (typeof ALL_PERMISSIONS)[number];

export interface Role {
  _id: string;
  name: string;
  permissions: Permission[];
}
