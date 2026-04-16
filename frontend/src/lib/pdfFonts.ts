// src/lib/pdfFonts.ts
import { Font } from "@react-pdf/renderer";
import * as fontkit from "fontkit";
import JameelNooriNastaleeq from "@/fonts/Jameel Noori Nastaleeq Regular.ttf";
import NotoNastaliqUrdu from "@/fonts/NotoNastaliqUrdu.ttf";
import { notoFontBase64 } from "@/fonts/notoBase64";
import DejaVuSans from "@/fonts/DejaVuSans.ttf";
import LiberationSansBold from "@/fonts/LiberationSans-Bold.ttf";
import LiberationSansItalic from "@/fonts/LiberationSans-Italic.ttf";
import LiberationSansRegular from "@/fonts/LiberationSans-Regular.ttf";
import LiberationSansBoldItalic from "@/fonts/LiberationSans-BoldItalic.ttf";
import NotoNaskhArabicRegular from "@/fonts/NotoNaskhArabic-Regular.ttf";
import NotoNaskhArabicBold from "@/fonts/NotoNaskhArabic-Bold.ttf";
import HelveticaRegular from "@/fonts/Helvetica.ttf";  // Download legal copy
import HelveticaBold from "@/fonts/Helvetica-Bold.ttf";
import HelveticaOblique from "@/fonts/Helvetica-Oblique.ttf";
let fontsRegistered = false;

export const registerPDFFonts = () => {
  if (fontsRegistered) return;

  try {
    // Register Nastaliq fonts with explicit weight/style variants so react-pdf
    // never silently falls back to Helvetica when bold or italic is requested.
    // Both weights map to the same file (no separate bold Nastaliq exists).
    Font.register({
      family: "Jameel Noori",
      fonts: [
        { src: JameelNooriNastaleeq, fontWeight: "normal", fontStyle: "normal" },
        { src: JameelNooriNastaleeq, fontWeight: "bold",   fontStyle: "normal" },
        { src: JameelNooriNastaleeq, fontWeight: "normal", fontStyle: "italic" },
        { src: JameelNooriNastaleeq, fontWeight: "bold",   fontStyle: "italic" },
      ],
    });

    Font.register({
      family: "DejaVuSans",
      src: DejaVuSans,
    });


    // Register Helvetica (React-PDF has built-in support)
    Font.register({
      family: 'Helvetica',
      fonts: [
        { src: HelveticaRegular, fontWeight: 'normal', fontStyle: 'normal' },
        { src: HelveticaBold, fontWeight: 'bold', fontStyle: 'normal' },
        { src: HelveticaOblique, fontWeight: 'normal', fontStyle: 'italic' },
      ]
    });

    Font.register({ family: "DejaVu", src: DejaVuSans });

    Font.register({
      family: "LiberationSans",
      fonts: [
        { src: LiberationSansRegular, fontWeight: "normal", fontStyle: "normal" },
        { src: LiberationSansItalic, fontWeight: "normal", fontStyle: "italic" },
        { src: LiberationSansBold, fontWeight: "bold", fontStyle: "normal" },
        { src: LiberationSansBoldItalic, fontWeight: "bold", fontStyle: "italic" },
      ],
    });

    Font.register({
      family: "NotoNaskhArabic",
      fonts: [
        { src: NotoNaskhArabicRegular, fontWeight: "normal", fontStyle: "normal" },
        { src: NotoNaskhArabicBold, fontWeight: "bold", fontStyle: "normal" },
        { src: NotoNaskhArabicRegular, fontWeight: "normal", fontStyle: "italic" },
        { src: NotoNaskhArabicBold, fontWeight: "bold", fontStyle: "italic" },
      ],
    });

    // Same guard for NotoNastaliqUrdu — one file, explicit variants.
    Font.register({
      family: "NotoNastaliqUrdu",
      fonts: [
        { src: NotoNastaliqUrdu, fontWeight: "normal", fontStyle: "normal" },
        { src: NotoNastaliqUrdu, fontWeight: "bold",   fontStyle: "normal" },
        { src: NotoNastaliqUrdu, fontWeight: "normal", fontStyle: "italic" },
        { src: NotoNastaliqUrdu, fontWeight: "bold",   fontStyle: "italic" },
      ],
    });

    fontsRegistered = true;
    console.log("✅ PDF fonts registered successfully");
  } catch (error) {
    console.error("❌ PDF Font registration failed:", error);
  }
};

/**
 * Cached fontkit Font instance for NotoNaskhArabic, built from the same
 * base64 buffer that @react-pdf/renderer registers. Used for deterministic
 * text-width measurement (shaping-aware) of Urdu strings in the letterhead.
 *
 * Decoded via atob → Uint8Array to avoid Node Buffer polyfill dependency.
 */
let _urduFont: fontkit.Font | null = null;
export function getUrduFontkitFont(): fontkit.Font | null {
  if (_urduFont) return _urduFont;
  try {
    const b64 = notoFontBase64.includes(",")
      ? notoFontBase64.split(",")[1]
      : notoFontBase64;
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    // fontkit accepts a Uint8Array directly in the browser build.
    _urduFont = (fontkit as any).create(bytes);
    return _urduFont;
  } catch (e) {
    console.warn("getUrduFontkitFont: failed to load NotoNaskhArabic for measurement", e);
    return null;
  }
}

export const PDF_FONTS = {
  urduPrimary: "NotoNaskhArabic",
  urduNastaleeq: "Jameel Noori",
  urduFallback: "NotoNastaliqUrdu",
  english: "LiberationSans",
};