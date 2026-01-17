import React from "react";
import { Text, View, Link } from "@react-pdf/renderer";

/* ------------ Safety Constants ------------ */
const MAX_RECURSION_DEPTH = 30;
const MAX_PARSE_ITERATIONS = 5000;

/* ------------ Security Check ------------ */
const validateHtmlContent = (html: string): { valid: boolean; error?: string } => {
  if (!html || typeof html !== 'string') {
    return { valid: false, error: 'Empty content' };
  }

  const dangerousPatterns = [
    { pattern: /<script[^>]*>/i, message: 'Script tags detected' },
    { pattern: /javascript:/i, message: 'JavaScript URLs detected' },
    { pattern: /on\w+\s*=\s*["']/i, message: 'Inline event handlers detected' },
  ];

  for (const { pattern, message } of dangerousPatterns) {
    if (pattern.test(html)) {
      return { valid: false, error: `Security: ${message}` };
    }
  }

  return { valid: true };
};

/* ------------ Font & Size Mapping ------------ */
const FONT_MAP: Record<string, string> = {
  "ql-font-arial": "Helvetica",
  "ql-font-times-new-roman": "Times-Roman",
  "ql-font-calibri": "Helvetica",
  "ql-font-sans-serif": "Helvetica",
  "ql-font-serif": "Times-Roman",
  "ql-font-monospace": "Courier",
};

const SIZE_MAP: Record<string, number> = {
  "ql-size-10px": 10, "ql-size-12px": 12, "ql-size-14px": 14, "ql-size-16px": 16,
  "ql-size-18px": 18, "ql-size-20px": 20, "ql-size-24px": 24, "ql-size-32px": 32,
  "ql-size-small": 10, "ql-size-large": 18, "ql-size-huge": 24,
};

/* ------------ Decode HTML Entities ------------ */
function decodeEntities(str: string): string {
  if (!str) return "";

  return str
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&ldquo;/gi, '"')
    .replace(/&rdquo;/gi, '"')
    .replace(/&lsquo;/gi, "'")
    .replace(/&rsquo;/gi, "'");
}

/* ------------ Extract Style from Tag ------------ */
function extractStyleFromTag(tagOpenHtml: string): Record<string, any> {
  const style: Record<string, any> = {};

  // ✅ Extract from style attribute
  const styleAttr = tagOpenHtml.match(/style="([^"]*)"/i)?.[1] ?? '';
  if (styleAttr) {
    styleAttr.split(';').forEach(rule => {
      const [kRaw, vRaw] = rule.split(':').map(s => s?.trim());
      if (!kRaw || !vRaw) return;

      const key = kRaw.toLowerCase();
      const value = vRaw.toLowerCase();

      switch (key) {
        case 'color':
          const rgbMatch = value.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
          if (rgbMatch) {
            const [_, r, g, b] = rgbMatch;
            const hex = `#${parseInt(r).toString(16).padStart(2, '0')}${parseInt(g).toString(16).padStart(2, '0')}${parseInt(b).toString(16).padStart(2, '0')}`;
            style.color = hex;
          } else if (value.startsWith('#')) {
            style.color = value;
          }
          break;

        case 'font-size':
          const sizeMatch = value.match(/(\d+)px/);
          if (sizeMatch) {
            style.fontSize = parseInt(sizeMatch[1]);
          }
          break;

        case 'font-weight':
          if (value === 'bold' || parseInt(value) >= 700) {
            style.fontWeight = 'bold';
          } else if (value === 'normal') {
            style.fontWeight = 'normal';
          }
          break;

        case 'text-decoration':
          if (value.includes('underline')) {
            style.textDecoration = 'underline';
          }
          break;

        case 'font-style':
          if (value === 'italic') {
            style.fontStyle = 'italic';
          }
          break;

        case 'text-align':
          if (['left', 'right', 'center', 'justify'].includes(value)) {
            style.textAlign = value;
          }
          break;
      }
    });
  }

  // ✅ Extract from class attribute
  const classAttr = tagOpenHtml.match(/class="([^"]*)"/i)?.[1] ?? '';
  if (classAttr) {
    const classes = classAttr.split(/\s+/);
    for (const c of classes) {
      // Alignment classes
      if (c === 'ql-align-center') {
        style.textAlign = 'center';
      } else if (c === 'ql-align-right') {
        style.textAlign = 'right';
      } else if (c === 'ql-align-justify') {
        style.textAlign = 'justify';
      }

      // Font classes
      if (FONT_MAP[c]) style.fontFamily = FONT_MAP[c];
      if (SIZE_MAP[c]) style.fontSize = SIZE_MAP[c];
    }
  }

  return style;
}

/* ------------ SAFE Inline Parser ------------ */
function parseInline(
  str: string,
  keyBase: string = "",
  depth: number = 0
): React.ReactNode[] {
  if (depth > MAX_RECURSION_DEPTH) {
    console.warn(`Max recursion depth (${MAX_RECURSION_DEPTH}) exceeded`);
    return ["[content too complex]"];
  }

  if (!str || str.trim().length === 0) return [];

  let left = str;
  const out: React.ReactNode[] = [];
  let childIdx = 0;
  let iterations = 0;

  const regexes = {
    tagWithStyle: /^<([a-z]+)\s+style="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/i,
    tagWithClass: /^<([a-z]+)\s+class="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/i,
    spanClass: /^<span\s+class="([^"]+)"[^>]*>([\s\S]*?)<\/span>/i,
    strongClass: /^<(?:strong|b)\s+class="([^"]+)"[^>]*>([\s\S]*?)<\/(?:strong|b)>/i,
    underlineClass: /^<u\s+class="([^"]+)"[^>]*>([\s\S]*?)<\/u>/i,
    bold: /^<(b|strong)>([\s\S]*?)<\/\1>/i,
    italic: /^<i>([\s\S]*?)<\/i>/i,
    underline: /^<u>([\s\S]*?)<\/u>/i,
    link: /^<a\s+[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i,
    selfClosing: /^<[a-zA-Z]+[^>]*\/>/,
    heading: /^<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/i,
    simpleTag: /^<([a-z]+)[^>]*>([\s\S]*?)<\/\1>/i,
  };

  while (left.length > 0) {
    iterations++;
    if (iterations > MAX_PARSE_ITERATIONS) {
      console.error(`Infinite loop detected in parseInline: ${left.substring(0, 100)}...`);
      out.push("[parsing error]");
      break;
    }

    let match: RegExpMatchArray | null = null;

    if ((match = left.match(regexes.tagWithStyle))) {
      const [, tagName, , content] = match;
      const style = extractStyleFromTag(match[0]);

      out.push(
        <Text key={`${keyBase}-${tagName}-style-${childIdx}`} style={style}>
          {parseInline(content, `${keyBase}-${tagName}-${childIdx}`, depth + 1)}
        </Text>
      );
      left = left.slice(match[0].length);
      childIdx++;
      continue;
    }

    if ((match = left.match(regexes.tagWithClass))) {
      const [, tagName, , content] = match;
      const style = extractStyleFromTag(match[0]);

      out.push(
        <Text key={`${keyBase}-${tagName}-class-${childIdx}`} style={style}>
          {parseInline(content, `${keyBase}-${tagName}-${childIdx}`, depth + 1)}
        </Text>
      );
      left = left.slice(match[0].length);
      childIdx++;
      continue;
    }

    if ((match = left.match(regexes.spanClass))) {
      const style = extractStyleFromTag(match[0]);
      out.push(
        <Text key={`${keyBase}-span-${childIdx}`} style={style}>
          {parseInline(match[2], `${keyBase}-span-${childIdx}`, depth + 1)}
        </Text>
      );
      left = left.slice(match[0].length);
      childIdx++;
      continue;
    }

    if ((match = left.match(regexes.strongClass))) {
      const style = extractStyleFromTag(match[0]);
      out.push(
        <Text key={`${keyBase}-strong-${childIdx}`} style={style}>
          {parseInline(match[2], `${keyBase}-strong-${childIdx}`, depth + 1)}
        </Text>
      );
      left = left.slice(match[0].length);
      childIdx++;
      continue;
    }

    if ((match = left.match(regexes.underlineClass))) {
      const style = extractStyleFromTag(match[0]);
      out.push(
        <Text key={`${keyBase}-uclass-${childIdx}`} style={style}>
          {parseInline(match[2], `${keyBase}-uclass-${childIdx}`, depth + 1)}
        </Text>
      );
      left = left.slice(match[0].length);
      childIdx++;
      continue;
    }

    if ((match = left.match(regexes.bold))) {
      const style = { fontWeight: 'bold' as const };
      out.push(
        <Text key={`${keyBase}-bold-${childIdx}`} style={style}>
          {parseInline(match[2], `${keyBase}-bold-${childIdx}`, depth + 1)}
        </Text>
      );
      left = left.slice(match[0].length);
      childIdx++;
      continue;
    }

    if ((match = left.match(regexes.italic))) {
      const style = { fontStyle: 'italic' as const };
      out.push(
        <Text key={`${keyBase}-italic-${childIdx}`} style={style}>
          {parseInline(match[1], `${keyBase}-italic-${childIdx}`, depth + 1)}
        </Text>
      );
      left = left.slice(match[0].length);
      childIdx++;
      continue;
    }

    if ((match = left.match(regexes.underline))) {
      const style = { textDecoration: 'underline' as const };
      out.push(
        <Text key={`${keyBase}-underline-${childIdx}`} style={style}>
          {parseInline(match[1], `${keyBase}-underline-${childIdx}`, depth + 1)}
        </Text>
      );
      left = left.slice(match[0].length);
      childIdx++;
      continue;
    }

    if ((match = left.match(regexes.link))) {
      out.push(
        <Link
          key={`${keyBase}-link-${childIdx}`}
          src={match[1]}
          style={{ color: "blue", textDecoration: "underline" }}
        >
          {parseInline(match[2], `${keyBase}-link-${childIdx}`, depth + 1)}
        </Link>
      );
      left = left.slice(match[0].length);
      childIdx++;
      continue;
    }

    if ((match = left.match(regexes.selfClosing))) {
      if (match[0].toLowerCase().includes('<br')) {
        out.push('\n');
      }
      left = left.slice(match[0].length);
      continue;
    }

    if ((match = left.match(regexes.heading))) {
      left = left.slice(match[0].length);
      continue;
    }

    if ((match = left.match(regexes.simpleTag))) {
      const [, tagName, content] = match;
      const style = extractStyleFromTag(match[0]);

      out.push(
        <Text key={`${keyBase}-${tagName}-${childIdx}`} style={style}>
          {parseInline(content, `${keyBase}-${tagName}-${childIdx}`, depth + 1)}
        </Text>
      );
      left = left.slice(match[0].length);
      childIdx++;
      continue;
    }

    const nextTagPos = left.search(/<[a-zA-Z!\/]/);
    if (nextTagPos === -1) {
      if (left.length > 0) {
        out.push(decodeEntities(left));
      }
      break;
    } else if (nextTagPos > 0) {
      out.push(decodeEntities(left.slice(0, nextTagPos)));
      left = left.slice(nextTagPos);
    } else {
      out.push(left[0]);
      left = left.slice(1);
    }

    childIdx++;
  }

  return out;
}

/* ------------ Process Lists ------------ */
function processList(html: string, isOrdered: boolean = false): React.ReactNode {
  const items: string[] = [];
  const liRegex = /<li[^>]*>([\s\S]*?)<\/li>/gi;
  let liMatch: RegExpExecArray | null;

  while ((liMatch = liRegex.exec(html)) !== null) {
    items.push(liMatch[1]);
  }

  return (
    <View style={{ marginLeft: 11, marginBottom: 2 }}>
      {items.map((item, index) => (
        <View key={`li-${index}`} style={{ flexDirection: 'row', marginBottom: 0 }}>
          <Text style={{ width: 15 }}>
            {isOrdered ? `${index + 1}.` : '•'}
          </Text>
          <Text style={{ flex: 1, marginLeft: 5 }}>
            {parseInline(item, `li-${index}`)}
          </Text>
        </View>
      ))}
    </View>
  );
}

/* ------------ MAIN Function ------------ */
export function htmlToPdfElements(html?: string | null): React.ReactNode {
  try {
    if (!html) return null;

    const validation = validateHtmlContent(html);
    if (!validation.valid) {
      return (
        <View style={{ padding: 5, backgroundColor: '#fff5f5', border: '1pt solid #fed7d7' }}>
          <Text style={{ fontSize: 9, color: '#c53030', fontWeight: 'bold' as const }}>
            ⚠️ {validation.error}
          </Text>
        </View>
      );
    }

    const decodedHtml = decodeEntities(html);

    // ✅ SIMPLE FIX: Replace alignment paragraphs with markers
    let processedHtml = decodedHtml
      .replace(/style="([^"]*?)color:\s*rgb\((\d+),\s*(\d+),\s*(\d+)\)([^"]*?)"/gi,
        (_match: string, before: string, r: string, g: string, b: string, after: string) => {
          const hex = `#${parseInt(r).toString(16).padStart(2, '0')}${parseInt(g).toString(16).padStart(2, '0')}${parseInt(b).toString(16).padStart(2, '0')}`;
          return `style="${before}color: ${hex}${after}"`;
        })
      .replace(/style="([^"]*?)font-weight:\s*bold([^"]*?)"/gi, 'style="$1font-weight: bold$2"')
      .replace(
        /<h([1-6])([^>]*)>([\s\S]*?)<\/h\1>/gi,
        (_m, level, attrs, content) => {
          const alignMatch = attrs.match(/ql-align-(center|right|justify)/);
          const align = alignMatch ? alignMatch[1] : 'left';
          return `[H${level}:${align}]${content}[/H]<br/>`;
        }
      )
      // ✅ SIMPLE: Mark aligned paragraphs
      .replace(/<p\s+class="[^"]*ql-align-(center|right|justify)[^"]*">([\s\S]*?)<\/p>/gi,
        '[ALIGN:$1]$2[/ALIGN]<br/>')
      // Remove other tags
      .replace(/<p[^>]*>/gi, "")
      .replace(/<\/p>/gi, "<br/>")
      .replace(/<div[^>]*>/gi, "")
      .replace(/<\/div>/gi, "<br/>")
      .replace(/<\/p>\s*<ul>/gi, "<ul>")
      .replace(/<br\s*\/?>/gi, "<br/>")
      .replace(/\n/g, "<br/>");

    const renderedBlocks: React.ReactNode[] = [];

    // Process lists
    const listRegex = /<(ul|ol)[^>]*>([\s\S]*?)<\/\1>/gi;
    let lastIndex = 0;
    let listMatch: RegExpExecArray | null;

    while ((listMatch = listRegex.exec(processedHtml)) !== null) {
      const beforeList = processedHtml.slice(lastIndex, listMatch.index);
      if (beforeList.trim()) {
        const blocks = beforeList.split(/<br\/?>/);
        blocks.forEach((block, idx) => {
          if (block.trim()) {

            const hMatch = block.match(/^\[H([1-6]):(left|center|right|justify)\]([\s\S]*?)\[\/H\]$/i);

            if (hMatch) {
              const level = Number(hMatch[1]);      // H1, H2, H3
              const align = hMatch[2];              // center / left
              const text = hMatch[3];               // actual heading text

              const fontSizes = [22, 18, 16, 14, 13, 12];

              renderedBlocks.push(
                <Text
                  key={`heading-${idx}`}
                  style={{
                    //fontWeight: 'bold',
                    fontSize: fontSizes[level - 1] || 16,
                    textAlign: align as any,
                    marginBottom: 4,
                  }}
                >
                  {parseInline(text.trim())}
                </Text>
              );

              return; // 🔴 very important
            }
            // ✅ FIXED: Check for alignment markers FIRST
            const alignMatch = block.match(/^\[ALIGN:(center|right|justify)\]([\s\S]*?)\[\/ALIGN\]$/i);
            if (alignMatch) {
              const alignment = alignMatch[1];
              const content = alignMatch[2];

              renderedBlocks.push(
                <Text
                  key={`align-before-${idx}`}
                  style={{
                    marginBottom: 1,
                    lineHeight: 1.25,
                    textAlign: alignment as 'center' | 'right' | 'justify'
                  }}
                >
                  {parseInline(content.trim(), `align-${idx}`)}
                </Text>
              );
            }
            // Check for heading
            else {
              const headingMatch = block.match(/^<heading level="([1-3])">([\s\S]*?)<\/heading>$/i);
              if (headingMatch) {
                const level = parseInt(headingMatch[1], 10);
                const fontSize = [22, 17, 15][level - 1] || 15;

                renderedBlocks.push(
                  <Text
                    key={`heading-${idx}`}
                    style={{
                      fontWeight: 'bold' as const,
                      fontSize,

                    }}
                  >
                    {parseInline(headingMatch[2], `heading-${idx}`)}
                  </Text>
                );
              }
              // Regular text
              else {
                renderedBlocks.push(
                  <Text
                    key={`text-before-${idx}`}
                    style={{
                      marginBottom: 1,
                      lineHeight: 1.25
                    }}
                  >
                    {parseInline(block.trim(), `text-${idx}`)}
                  </Text>
                );
              }
            }
          }
        });
      }

      const isOrdered = listMatch[1].toLowerCase() === 'ol';
      renderedBlocks.push(
        <View key={`list-${renderedBlocks.length}`}>
          {processList(listMatch[2], isOrdered)}
        </View>
      );

      lastIndex = listRegex.lastIndex;
    }

    // Remaining text
    const afterLastList = processedHtml.slice(lastIndex);
    if (afterLastList.trim()) {
      const blocks = afterLastList.split(/<br\/?>/);
      blocks.forEach((block, idx) => {
        if (block.trim()) {
          // ✅ FIXED: Check for alignment markers FIRST
          const alignMatch = block.match(/^\[ALIGN:(center|right|justify)\]([\s\S]*?)\[\/ALIGN\]$/i);
          if (alignMatch) {
            const alignment = alignMatch[1];
            const content = alignMatch[2];

            renderedBlocks.push(
              <Text
                key={`align-after-${idx}`}
                style={{
                  marginBottom: 1,
                  lineHeight: 1.25,
                  textAlign: alignment as 'center' | 'right' | 'justify'
                }}
              >
                {parseInline(content.trim(), `align-after-${idx}`)}
              </Text>
            );
          }
          // Check for heading
          else {
            const headingMatch = block.match(/^<heading level="([1-3])">([\s\S]*?)<\/heading>$/i);
            if (headingMatch) {
              const level = parseInt(headingMatch[1], 10);
              const fontSize = [22, 17, 15][level - 1] || 15;

              renderedBlocks.push(
                <Text
                  key={`heading-after-${idx}`}
                  style={{
                    fontWeight: 'bold' as const,
                    fontSize,
                    marginTop: idx > 0 ? 10 : 0,
                  }}
                >
                  {parseInline(headingMatch[2], `heading-${idx}`)}
                </Text>
              );
            }
            // Regular text
            else {
              renderedBlocks.push(
                <Text
                  key={`text-after-${idx}`}
                  style={{
                    marginBottom: 1,
                    lineHeight: 1.25
                  }}
                >
                  {parseInline(block.trim(), `text-${idx}`)}
                </Text>
              );
            }
          }
        }
      });
    }

    if (renderedBlocks.length === 0) {
      const plainText = processedHtml
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (plainText) {
        renderedBlocks.push(
          <Text key="plain-text" style={{ fontSize: 10, lineHeight: 1.4 }}>
            {plainText}
          </Text>
        );
      }
    }

    return <View>{renderedBlocks}</View>;

  } catch (error: any) {
    console.error("htmlToPdfElements error:", error);

    return (
      <View style={{ padding: 5, backgroundColor: '#fff5f5', border: '1pt solid #fed7d7' }}>
        <Text style={{ fontSize: 9, color: '#c53030', fontWeight: 'bold' as const }}>
          ⚠️ Error rendering content
        </Text>
        <Text style={{ fontSize: 8, color: '#000000', marginTop: 2 }}>
          {error.message || 'Unknown error'}
        </Text>
      </View>
    );
  }
}

export type PdfTextStyle = {
  fontSize?: number;
  fontFamily?: string;
  textDecoration?: 'underline';
  fontStyle?: 'italic';
  fontWeight?: 'bold' | 'normal' | number;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  color?: string;
};