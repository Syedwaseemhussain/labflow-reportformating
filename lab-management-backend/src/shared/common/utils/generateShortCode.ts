/**
 * Generate a smart shortCode from a lab's name
 * e.g., "Shifa Labs" => "SHL", "Sana Labs" => "SAL1" (if SAL already exists)
 */
import { Model } from 'mongoose';
import { LabDocument } from '@modules/laboratories/labs/schemas/labs.schema';

export async function generateSmartShortCode(name: string, labModel: any): Promise<string> {
  if (!name || typeof name !== 'string') return Promise.resolve('LAB');

    const parts = name
      .replace(/[^a-zA-Z0-9 ]/g, '') // remove special characters
      .split(' ')
      .filter(Boolean);

    let base = '';

    // 🧠 SMART base initials logic
    if (parts.length === 2) {
      // e.g. "Shifa Labs" → SH + L = SHL
      base = (parts[0].slice(0, 2) + parts[1][0]).toUpperCase();
    } else if (parts.length >= 3) {
      // e.g. "Shifa Labs Advanced" → S + L + A = SLA
      base = (parts[0][0] + parts[1][0] + parts[2][0]).toUpperCase();
    } else {
      // fallback: first 3 letters
      base = parts[0].slice(0, 3).toUpperCase();
    }

    // 🧪 Ensure uniqueness
    let shortCode = base;
    let i = 1;

    // ✅ Ensure uniqueness from DB
    while (await labModel.exists({ shortCode })) {
      shortCode = `${base}${i}`;
      i++;
    }

    //existing.add(shortCode);
    return shortCode;
  }
