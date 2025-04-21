// ✅ src/lib/constants.ts
import { z } from "zod";

export const API_BASE_URL = "http://localhost:3000"; // or your actual backend URL

// ✅ Pakistani mobile number
export const mobileZod = z.string().regex(/^03[0-9]{9}$/, {
  message: "Enter valid Pakistani mobile number (e.g., 03XXXXXXXXX)",
});
