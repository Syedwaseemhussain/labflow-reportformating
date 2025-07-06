// utils/barcodeGenerator.ts
import JsBarcode from "jsbarcode";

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
