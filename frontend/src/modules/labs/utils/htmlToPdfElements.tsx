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
  "ql-size-12px": 12, "ql-size-14px": 14, "ql-size-16px": 16,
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

/* ------------ Extract Style from Class ------------ */
function extractStyleFromClass(classAttr?: string): Record<string, any> {
  if (!classAttr) return {};

  const classes = classAttr.split(/\s+/);
  const style: Record<string, any> = {};

  for (const c of classes) {
    if (FONT_MAP[c]) style.fontFamily = FONT_MAP[c];
    if (SIZE_MAP[c]) style.fontSize = SIZE_MAP[c];
  }

  return style;
}

/* ------------ SAFE Inline Parser ------------ */
function parseInline(
  str: string,
  keyBase: string = "",
  depth: number = 0
): React.ReactNode[] {
  // ✅ SAFETY: Check recursion depth
  if (depth > MAX_RECURSION_DEPTH) {
    console.warn(`Max recursion depth (${MAX_RECURSION_DEPTH}) exceeded`);
    return ["[content too complex]"];
  }

  if (!str || str.trim().length === 0) return [];

  let left = str;
  const out: React.ReactNode[] = [];
  let childIdx = 0;
  let iterations = 0;

  // Pre-compile regexes for better performance
  const regexes = {
    spanClass: /^<span\s+class="([^"]+)"[^>]*>([\s\S]*?)<\/span>/i,
    strongClass: /^<(?:strong|b)\s+class="([^"]+)"[^>]*>([\s\S]*?)<\/(?:strong|b)>/i,
    underlineClass: /^<u\s+class="([^"]+)"[^>]*>([\s\S]*?)<\/u>/i,
    bold: /^<(b|strong)>([\s\S]*?)<\/\1>/i,
    italic: /^<i>([\s\S]*?)<\/i>/i,
    underline: /^<u>([\s\S]*?)<\/u>/i,
    link: /^<a\s+[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i,
    selfClosing: /^<[a-zA-Z]+[^>]*\/>/,
    heading: /^<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/i,
  };

  while (left.length > 0) {
    // ✅ SAFETY: Prevent infinite loops
    iterations++;
    if (iterations > MAX_PARSE_ITERATIONS) {
      console.error(`Infinite loop detected in parseInline: ${left.substring(0, 100)}...`);
      out.push("[parsing error]");
      break;
    }

    let match: RegExpMatchArray | null = null;

    // Try each regex in order
    if ((match = left.match(regexes.spanClass))) {
      const style = extractStyleFromClass(match[1]);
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
      const style = { ...extractStyleFromClass(match[1]), fontWeight: "bold" as const };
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
      const style = {
        ...extractStyleFromClass(match[1]),
        textDecoration: "underline" as const
      };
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
      out.push(
        <Text key={`${keyBase}-bold-${childIdx}`} style={{ fontWeight: "bold" as const }}>
          {parseInline(match[2], `${keyBase}-bold-${childIdx}`, depth + 1)}
        </Text>
      );
      left = left.slice(match[0].length);
      childIdx++;
      continue;
    }

    if ((match = left.match(regexes.italic))) {
      out.push(
        <Text key={`${keyBase}-italic-${childIdx}`} style={{ fontStyle: "italic" as const }}>
          {parseInline(match[1], `${keyBase}-italic-${childIdx}`, depth + 1)}
        </Text>
      );
      left = left.slice(match[0].length);
      childIdx++;
      continue;
    }

    if ((match = left.match(regexes.underline))) {
      out.push(
        <Text key={`${keyBase}-underline-${childIdx}`} style={{ textDecoration: "underline" as const }}>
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
      // Skip self-closing tags like <br/>, <img/>
      left = left.slice(match[0].length);
      continue;
    }

    if ((match = left.match(regexes.heading))) {
      // Handle headings at inline level (unlikely, but safe)
      left = left.slice(match[0].length);
      continue;
    }

    // No regex matched - find next tag start
    const nextTagPos = left.search(/<[a-zA-Z!\/]/);
    if (nextTagPos === -1) {
      // No more tags, push remaining text
      if (left.length > 0) {
        out.push(decodeEntities(left));
      }
      break;
    } else if (nextTagPos > 0) {
      // Text before next tag
      out.push(decodeEntities(left.slice(0, nextTagPos)));
      left = left.slice(nextTagPos);
    } else {
      // Starts with '<' but no regex matched - skip one character to prevent infinite loop
      out.push(left[0]);
      left = left.slice(1);
    }

    childIdx++;
  }

  return out;
}

/* ------------ MAIN Function ------------ */
export function htmlToPdfElements(html?: string | null): React.ReactNode {
  try {
    // ✅ SAFETY: Validate input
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

    // Decode HTML entities
    const decodedHtml = decodeEntities(html);

    // Pre-process HTML
    let processedHtml = decodedHtml
      .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_match: string, level: string, content: string) => {
        return `<heading level="${level}">${content}</heading><br/>`;
      })
      .replace(/<div[^>]*>/gi, "")
      .replace(/<\/div>/gi, "<br/>")
      .replace(/<p[^>]*>/gi, "")
      .replace(/<\/p>/gi, "<br/>")
      .replace(/<br\s*\/?>/gi, "<br/>")
      .replace(/\n/g, "<br/>");

    // Split into blocks
    const blocks: string[] = [];
    let remaining = processedHtml;

    // Extract list blocks first
    const listRegex = /<(ul|ol)[^>]*>([\s\S]*?)<\/\1>/gi;
    let lastIndex = 0;
    let listMatch: RegExpExecArray | null;

    while ((listMatch = listRegex.exec(processedHtml)) !== null) {
      // Text before list
      const beforeList = processedHtml.slice(lastIndex, listMatch.index);
      if (beforeList.trim()) {
        blocks.push(...beforeList.split(/<br\/>/).filter(block => block.trim()));
      }

      // List block
      blocks.push(listMatch[0]);
      lastIndex = listRegex.lastIndex;
    }

    // Remaining text after last list
    const afterLastList = processedHtml.slice(lastIndex);
    if (afterLastList.trim()) {
      blocks.push(...afterLastList.split(/<br\/>/).filter(block => block.trim()));
    }

    // If no blocks found (no lists), split by <br/>
    if (blocks.length === 0) {
      blocks.push(...processedHtml.split(/<br\/>/).filter(block => block.trim()));
    }

    // Render blocks
    const renderedBlocks: React.ReactNode[] = [];

    blocks.forEach((block, index) => {
      const blockKey = `block-${index}`;

      // Heading block
      const headingMatch = block.match(/^<heading level="([1-3])">([\s\S]*?)<\/heading>$/i);
      if (headingMatch) {
        const level = parseInt(headingMatch[1], 10);
        const fontSize = [22, 17, 15][level - 1] || 15;

        renderedBlocks.push(
          <Text
            key={blockKey}
            style={{
              fontWeight: "bold" as const,
              fontSize,
              marginVertical: 5,
              marginBottom: 8
            }}
          >
            {parseInline(headingMatch[2], `${blockKey}-heading`)}
          </Text>
        );
        return;
      }

      // Unordered list
      if (block.startsWith('<ul')) {
        const items: string[] = [];
        const liRegex = /<li[^>]*>([\s\S]*?)<\/li>/gi;
        let liMatch: RegExpExecArray | null;

        while ((liMatch = liRegex.exec(block)) !== null) {
          items.push(liMatch[1]);
        }

        renderedBlocks.push(
          <View key={blockKey} style={{ marginLeft: 15, marginBottom: 6 }}>
            {items.map((item, itemIndex) => (
              <Text key={`${blockKey}-li-${itemIndex}`} style={{ marginBottom: 2 }}>
                • {parseInline(item, `${blockKey}-li-${itemIndex}`)}
              </Text>
            ))}
          </View>
        );
        return;
      }

      // Ordered list
      if (block.startsWith('<ol')) {
        const items: string[] = [];
        const liRegex = /<li[^>]*>([\s\S]*?)<\/li>/gi;
        let liMatch: RegExpExecArray | null;

        while ((liMatch = liRegex.exec(block)) !== null) {
          items.push(liMatch[1]);
        }

        renderedBlocks.push(
          <View key={blockKey} style={{ marginLeft: 15, marginBottom: 6 }}>
            {items.map((item, itemIndex) => (
              <Text key={`${blockKey}-li-${itemIndex}`} style={{ marginBottom: 2 }}>
                {itemIndex + 1}. {parseInline(item, `${blockKey}-li-${itemIndex}`)}
              </Text>
            ))}
          </View>
        );
        return;
      }

      // Regular text block
      if (block.trim()) {
        renderedBlocks.push(
          <Text key={blockKey} style={{ marginBottom: 4, lineHeight: 1.4 }}>
            {parseInline(block, blockKey)}
          </Text>
        );
      }
    });

    return <View>{renderedBlocks}</View>;

  } catch (error: any) {
    console.error("htmlToPdfElements error:", error);

    // ✅ SAFETY: Graceful error handling
    return (
      <View style={{ padding: 5, backgroundColor: '#fff5f5', border: '1pt solid #fed7d7' }}>
        <Text style={{ fontSize: 9, color: '#c53030', fontWeight: 'bold' as const }}>
          ⚠️ Error rendering content
        </Text>
        <Text style={{ fontSize: 8, color: '#718096', marginTop: 2 }}>
          {error.message || 'Unknown error'}
        </Text>
      </View>
    );
  }
}