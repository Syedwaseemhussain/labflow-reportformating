// src/lib/pdfFonts.ts
import { Font } from "@react-pdf/renderer";
import JameelNooriNastaleeq from "@/fonts/Jameel Noori Nastaleeq Regular.ttf";

let fontsRegistered = false;

export const registerPDFFonts = () => {
    if (fontsRegistered) return;

    try {
        // ✅ Font register karte waqt jo name diya hai, wahi PDF_FONTS mein use karein
        Font.register({
            family: "Jameel Noori",
            src: JameelNooriNastaleeq,
        });


        fontsRegistered = true;
        console.log("✅ PDF fonts registered successfully");
    } catch (error) {
        console.error("❌ PDF Font registration failed:", error);
    }
};

// ✅ PDF_FONTS mein WAHI NAME use karein
export const PDF_FONTS = {
    urdu: "Jameel Noori", // ✅ YEH WAHI NAME HONA CHAHIYE
    english: "Helvetica",
};