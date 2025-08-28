export type PdfTextStyle = {
  fontSize?: number;
  fontFamily?: string;
  textDecoration?: 'underline';
  fontStyle?: 'italic';
  fontWeight?: 'bold';
  textAlign?: 'left' | 'center' | 'right' | 'justify';
};

// Quill size *class* mapping (if you also enabled class-based sizes)
const sizeClassMap: Record<string, number> = {
  small: 10,
  normal: 12,
  large: 18,
  huge: 32,
};

// Quill font class → pdf font-family
// If you didn't register Arial/Calibri, these will gracefully fall back
// to built-ins.
const fontClassMap: Record<string, string> = {
  'arial': 'Arial' || 'Helvetica',
  'calibri': 'Calibri' || 'Helvetica',
  'times-new-roman': 'Times-Roman',
  'sans-serif': 'Helvetica',
  'serif': 'Times-Roman',
  'monospace': 'Courier',
};

// Read style="" & class="" and return PDF style object
export function styleFromTagAttributes(tagOpenHtml: string): PdfTextStyle {
  const style: PdfTextStyle = {};

  // style="font-size: 18px; text-decoration: underline;"
  const styleAttr = tagOpenHtml.match(/style="([^"]*)"/i)?.[1] ?? '';
  styleAttr.split(';').forEach(rule => {
    const [kRaw, vRaw] = rule.split(':').map(s => s?.trim()?.toLowerCase());
    if (!kRaw || !vRaw) return;
    if (kRaw === 'font-size') {
      const n = parseInt(vRaw, 10);
      if (!Number.isNaN(n)) style.fontSize = n;
    }
    if (kRaw === 'text-decoration' && vRaw.includes('underline')) {
      style.textDecoration = 'underline';
    }
    if (kRaw === 'text-align') {
      if (['left', 'right', 'center', 'justify'].includes(vRaw)) {
        style.textAlign = vRaw as PdfTextStyle['textAlign'];
      }
    }
  });

  // class="ql-font-arial ql-size-large ql-align-center"
  const classAttr = tagOpenHtml.match(/class="([^"]*)"/i)?.[1] ?? '';
  const fontClass = classAttr.match(/ql-font-([a-z-]+)/i)?.[1];
  if (fontClass) style.fontFamily = fontClassMap[fontClass] || 'Helvetica';

  const sizeClass = classAttr.match(/ql-size-(small|normal|large|huge)/i)?.[1];
  if (sizeClass) style.fontSize = sizeClassMap[sizeClass];

  const alignClass = classAttr.match(/ql-align-(center|right|justify)/i)?.[1];
  if (alignClass) style.textAlign = alignClass as PdfTextStyle['textAlign'];

  return style;
}
