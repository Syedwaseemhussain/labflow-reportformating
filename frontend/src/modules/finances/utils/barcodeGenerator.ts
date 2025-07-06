// utils/barcodeGenerator.ts
import JsBarcode from "jsbarcode";
import QRCode from "qrcode";

export const generateBarcodeBase64 = (value: string): string => {
  const canvas = document.createElement("canvas");
  JsBarcode(canvas, value, {
    format: "CODE128",
    displayValue: false,
        width: 2,
        height: 50,
        margin: 0,
  });
  return canvas.toDataURL("image/png");
};

//QR QRCode

export const generateQRCodeBase64 = async (text: string): Promise<string> => {
  try {
    const dataUrl = await QRCode.toDataURL(text, {
      errorCorrectionLevel: "H", // high quality
      margin: 2,
      scale: 4,
    });
    return dataUrl;
  } catch (err) {
    console.error("QR code generation failed", err);
    return "";
  }
};