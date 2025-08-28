import React from "react";
import { Text, View, Link } from "@react-pdf/renderer";

/* ------------ Mapping Quill classes to PDF styles ------------ */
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

function decodeEntities(str: string) {
  return str
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

/* ---------- Style Extraction from class="..." ----------- */
function extractStyleFromClass(classAttr?: string) {
  if (!classAttr) return {};
  const classes = classAttr.split(/\s+/);
  const style: any = {};
  for (const c of classes) {
    if (FONT_MAP[c]) style.fontFamily = FONT_MAP[c];
    if (SIZE_MAP[c]) style.fontSize = SIZE_MAP[c];
    // Extend here if more styles added
  }
  return style;
}

/* --------- Recursion-safe Inline Parser with keys --------- */
function parseInline(
  str: string,
  keyBase: string = "",
  _depth = 0
): React.ReactNode[] {
  if (!str) return [];
  if (_depth > 30) return ["[max depth]"];
  let left = str;
  const out: React.ReactNode[] = [];
  let childIdx = 0;

  // Regexes (add more if needed)
  const spanClassRe = /^<span class="([^"]+)">([\s\S]*?)<\/span>/i;
  const strongClassRe = /^<(?:strong|b) class="([^"]+)">([\s\S]*?)<\/(?:strong|b)>/i;
  const underlineClassRe = /^<u class="([^"]+)">([\s\S]*?)<\/u>/i;
  const boldRe = /^<(b|strong)>([\s\S]*?)<\/\1>/i;
  const italicRe = /^<i>([\s\S]*?)<\/i>/i;
  const underlineRe = /^<u>([\s\S]*?)<\/u>/i;
  const linkRe = /^<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i;

  while (left.length) {
    let m: RegExpMatchArray | null;

    // span with class
    if ((m = left.match(spanClassRe))) {
      const style = extractStyleFromClass(m[1]);
      out.push(
        <Text key={`${keyBase}-span-${childIdx}`} style={style}>
          {parseInline(m[2], `${keyBase}-span-${childIdx}`, _depth + 1)}
        </Text>
      );
      left = left.slice(m[0].length);
      childIdx++;
      continue;
    }
    // strong/b with class
    if ((m = left.match(strongClassRe))) {
      const style = { ...extractStyleFromClass(m[1]), fontWeight: "bold" };
      out.push(
        <Text key={`${keyBase}-strong-${childIdx}`} style={style}>
          {parseInline(m[2], `${keyBase}-strong-${childIdx}`, _depth + 1)}
        </Text>
      );
      left = left.slice(m[0].length);
      childIdx++;
      continue;
    }
    // underline with class
    if ((m = left.match(underlineClassRe))) {
      const style = { ...extractStyleFromClass(m[1]), textDecoration: "underline" };
      out.push(
        <Text key={`${keyBase}-uclass-${childIdx}`} style={style}>
          {parseInline(m[2], `${keyBase}-uclass-${childIdx}`, _depth + 1)}
        </Text>
      );
      left = left.slice(m[0].length);
      childIdx++;
      continue;
    }
    // bold/strong (plain)
    if ((m = left.match(boldRe))) {
      out.push(
        <Text key={`${keyBase}-bold-${childIdx}`} style={{ fontWeight: "bold" }}>
          {parseInline(m[2], `${keyBase}-bold-${childIdx}`, _depth + 1)}
        </Text>
      );
      left = left.slice(m[0].length);
      childIdx++;
      continue;
    }
    // italic (plain)
    if ((m = left.match(italicRe))) {
      out.push(
        <Text key={`${keyBase}-italic-${childIdx}`} style={{ fontStyle: "italic" }}>
          {parseInline(m[1], `${keyBase}-italic-${childIdx}`, _depth + 1)}
        </Text>
      );
      left = left.slice(m[0].length);
      childIdx++;
      continue;
    }
    // underline (plain)
    if ((m = left.match(underlineRe))) {
      out.push(
        <Text key={`${keyBase}-underline-${childIdx}`} style={{ textDecoration: "underline" }}>
          {parseInline(m[1], `${keyBase}-underline-${childIdx}`, _depth + 1)}
        </Text>
      );
      left = left.slice(m[0].length);
      childIdx++;
      continue;
    }
    // link
    if ((m = left.match(linkRe))) {
      out.push(
        <Link
          key={`${keyBase}-link-${childIdx}`}
          src={m[1]}
          style={{ color: "blue", textDecoration: "underline" }}
        >
          {parseInline(m[2], `${keyBase}-link-${childIdx}`, _depth + 1)}
        </Link>
      );
      left = left.slice(m[0].length);
      childIdx++;
      continue;
    }
    // Fallback: plain text up to next tag
    const nextTag = left.indexOf("<");
    if (nextTag === -1) {
      out.push(decodeEntities(left));
      break;
    } else {
      if (nextTag > 0) out.push(decodeEntities(left.slice(0, nextTag)));
      left = left.slice(nextTag);
      childIdx++;
    }
  }
  return out;
}

/* ------------ Block-level Parser ------------ */
export function htmlToPdfElements(html?: string | null): React.ReactNode {
  if (!html) return null;
  html = decodeEntities(html);

  html = html.replace(/<h([1-3])[^>]*>([\s\S]*?)<\/h\1>/gi, (_m, lvl, txt) => {
    return `<heading level="${lvl}">${txt}</heading><br/>`;
  });
  html = html.replace(/<div>/gi, "").replace(/<\/div>/gi, "<br/>");
  html = html.replace(/<\/p>/gi, "<br/>").replace(/<p[^>]*>/gi, "");
  html = html.replace(/<br\s*\/?>/gi, "<br/>");

  // Split with list block detection
  const parts: string[] = [];
  let remaining = html;
  const listBlockRe = /<(ul|ol)>([\s\S]*?)<\/\1>/i;
  while (remaining.length) {
    const m = remaining.match(listBlockRe);
    if (m && m.index !== undefined) {
      const before = remaining.slice(0, m.index);
      before
        .split(/<br\/>/)
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((s) => parts.push(s));
      parts.push(m[0]);
      remaining = remaining.slice(m.index + m[0].length);
    } else {
      remaining
        .split(/<br\/>/)
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((s) => parts.push(s));
      break;
    }
  }

  const nodes: React.ReactNode[] = [];
  parts.forEach((chunk, i) => {
    // heading
    const hm = chunk.match(/^<heading level="([1-3])">([\s\S]*?)<\/heading>$/i);
    if (hm) {
      const size = [22, 17, 15][parseInt(hm[1], 10) - 1];
      nodes.push(
        <Text key={`h-${i}`} style={{ fontWeight: "bold", fontSize: size, marginVertical: 5 }}>
          {parseInline(hm[2], `h-${i}`)}
        </Text>
      );
      return;
    }
    // unordered list
    if (/^<ul>/.test(chunk)) {
      const items = Array.from(chunk.matchAll(/<li>([\s\S]*?)<\/li>/gi)).map((m) => m[1]);
      nodes.push(
        <View key={`ul-${i}`} style={{ marginLeft: 12, marginBottom: 4 }}>
          {items.map((it, idx) => (
            <Text key={`ul-li-${i}-${idx}`}>• {parseInline(it, `ul-li-${i}-${idx}`)}</Text>
          ))}
        </View>
      );
      return;
    }
    // ordered list
    if (/^<ol>/.test(chunk)) {
      const items = Array.from(chunk.matchAll(/<li>([\s\S]*?)<\/li>/gi)).map((m) => m[1]);
      nodes.push(
        <View key={`ol-${i}`} style={{ marginLeft: 12, marginBottom: 4 }}>
          {items.map((it, idx) => (
            <Text key={`ol-li-${i}-${idx}`}>
              {idx + 1}. {parseInline(it, `ol-li-${i}-${idx}`)}
            </Text>
          ))}
        </View>
      );
      return;
    }
    // plain paragraph line
    nodes.push(
      <Text key={`p-${i}`} style={{ marginBottom: 2 }}>
        {parseInline(chunk, `p-${i}`)}
      </Text>
    );
  });

  return <View>{nodes}</View>;
}
