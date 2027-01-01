const BLOCKED_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'option',
  'svg',
  'math',
  'link',
  'meta',
  'base',
]);

const ALLOWED_TAGS = new Set([
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'br',
  'hr',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'blockquote',
  'pre',
  'code',
  'ul',
  'ol',
  'li',
  'a',
  'span',
  'div',
  'sub',
  'sup',
  'img',
]);

const SAFE_COLOR_RE =
  /^(#[0-9a-fA-F]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)|[a-zA-Z]{3,20})$/;

const SAFE_CLASS_RE = /^[a-zA-Z0-9_-]+$/;

function sanitizeStyle(styleValue: string): string {
  const safeParts: string[] = [];
  for (const decl of styleValue.split(';')) {
    const colonIdx = decl.indexOf(':');
    if (colonIdx === -1) continue;
    const prop = decl.slice(0, colonIdx).trim().toLowerCase();
    const val = decl.slice(colonIdx + 1).trim();
    if ((prop === 'color' || prop === 'background-color') && SAFE_COLOR_RE.test(val)) {
      safeParts.push(`${prop}: ${val}`);
    }
  }
  return safeParts.join('; ');
}

function isSafeUrl(url: string, allowDataImage = false): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return true;

  if (allowDataImage && /^data:image\/(png|jpe?g|gif|webp);base64,[a-zA-Z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }

  try {
    const parsed = new URL(trimmed, 'https://example.invalid');
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

function sanitizeNode(node: Node, doc: Document): Node | null {
  if (node.nodeType === 3) {
    return doc.createTextNode(node.textContent ?? '');
  }
  if (node.nodeType !== 1) {
    return null;
  }

  const el = node as Element;
  const tag = el.tagName.toLowerCase();

  if (BLOCKED_TAGS.has(tag)) {
    return null;
  }

  if (!ALLOWED_TAGS.has(tag)) {
    const frag = doc.createDocumentFragment();
    for (const child of Array.from(el.childNodes)) {
      const cleanChild = sanitizeNode(child, doc);
      if (cleanChild) frag.appendChild(cleanChild);
    }
    return frag;
  }

  const cleanEl = doc.createElement(tag);

  const rawClass = el.getAttribute('class');
  if (rawClass) {
    const safeClasses = rawClass
      .split(/\s+/)
      .filter((token) => SAFE_CLASS_RE.test(token));
    if (safeClasses.length > 0) {
      cleanEl.setAttribute('class', safeClasses.join(' '));
    }
  }

  const rawStyle = el.getAttribute('style');
  if (rawStyle) {
    const safeStyle = sanitizeStyle(rawStyle);
    if (safeStyle) {
      cleanEl.setAttribute('style', safeStyle);
    }
  }

  if (tag === 'a') {
    const href = el.getAttribute('href') ?? '';
    if (isSafeUrl(href)) {
      cleanEl.setAttribute('href', href.trim());
      if (href.trim().startsWith('http://') || href.trim().startsWith('https://')) {
        cleanEl.setAttribute('target', '_blank');
        cleanEl.setAttribute('rel', 'noopener noreferrer');
      }
    }
  } else if (tag === 'img') {
    const src = el.getAttribute('src') ?? '';
    if (!isSafeUrl(src, true)) {
      return null;
    }
    cleanEl.setAttribute('src', src.trim());
    const alt = el.getAttribute('alt');
    if (alt !== null) cleanEl.setAttribute('alt', alt);
  }

  for (const child of Array.from(el.childNodes)) {
    const cleanChild = sanitizeNode(child, doc);
    if (cleanChild) cleanEl.appendChild(cleanChild);
  }

  return cleanEl;
}

/**
 * Sanitizes rich-text HTML (e.g. from ReactQuill) against an explicit tag/attribute allowlist.
 */
export function sanitizeHtml(html: string): string {
  if (typeof html !== 'string' || !html.trim()) return '';

  if (typeof DOMParser === 'undefined') {
    return html.replace(/<[^>]*>/g, '');
  }

  const parser = new DOMParser();
  const parsed = parser.parseFromString(html, 'text/html');
  const outDoc = parsed.implementation.createHTMLDocument('');
  const container = outDoc.createElement('div');

  for (const child of Array.from(parsed.body.childNodes)) {
    const cleanChild = sanitizeNode(child, outDoc);
    if (cleanChild) container.appendChild(cleanChild);
  }

  return container.innerHTML;
}
