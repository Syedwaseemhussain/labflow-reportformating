// utils/splitTextChunks.ts
export function splitTextByLength(text: string, maxLen: number = 1200) {
  if (!text) return [""];
  let clean = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const result = [];
  let idx = 0;
  while (idx < clean.length) {
    result.push(clean.slice(idx, idx + maxLen));
    idx += maxLen;
  }
  return result;
}
