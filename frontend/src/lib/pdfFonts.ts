// src/lib/pdfFonts.ts
import { Font } from "@react-pdf/renderer";

let fontsRegistered = false;

export const registerPDFFonts = () => {
    if (fontsRegistered) return;

    try {
        // ✅ Font register karte waqt jo name diya hai, wahi PDF_FONTS mein use karein
        Font.register({
            family: "Jameel Noori Nastaleeq Regular", // ✅ YEH NAME
            src: "/fonts/Jameel Noori Nastaleeq Regular.ttf",
        });

        fontsRegistered = true;
        console.log("✅ PDF fonts registered successfully");
    } catch (error) {
        console.error("❌ PDF Font registration failed:", error);
    }
};

// ✅ PDF_FONTS mein WAHI NAME use karein
export const PDF_FONTS = {
    urdu: "Jameel Noori Nastaleeq Regular", // ✅ YEH WAHI NAME HONA CHAHIYE
    english: "Helvetica",
};