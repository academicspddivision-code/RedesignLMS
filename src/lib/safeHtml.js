/**
 * Safe rendering of rich text written in the Laravel admin (CKEditor), e.g. FAQ answers.
 *
 * sanitizeHtml(): keeps a small allowlist of formatting tags, drops every attribute
 * (except a safe href on <a>), removes script/style/iframe/... with their content and
 * unwraps any other tag (its text is kept). HTML entities (&nbsp; &ldquo; ...) are decoded
 * by the browser's parser, so the result can be passed to dangerouslySetInnerHTML.
 *
 * htmlToText(): plain text for places that must not contain markup (titles, search).
 */

const ALLOWED = new Set(['P', 'BR', 'UL', 'OL', 'LI', 'STRONG', 'B', 'EM', 'I', 'U', 'A', 'H4', 'H5', 'BLOCKQUOTE']);
const DROP_WITH_CONTENT = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'MATH', 'FORM', 'INPUT', 'BUTTON', 'TEXTAREA', 'SELECT']);
const SAFE_HREF = /^(https?:|mailto:|tel:|\/(?!\/))/i;

function parse(html) {
  return new DOMParser().parseFromString(`<body>${html ?? ''}</body>`, 'text/html').body;
}

function clean(node, doc) {
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) continue;
    if (child.nodeType !== Node.ELEMENT_NODE) { child.remove(); continue; }

    const tag = child.tagName.toUpperCase();
    if (DROP_WITH_CONTENT.has(tag)) { child.remove(); continue; }

    clean(child, doc);

    if (!ALLOWED.has(tag)) {
      // Unwrap: keep the (already cleaned) children, drop the element itself.
      const frag = doc.createDocumentFragment();
      while (child.firstChild) frag.appendChild(child.firstChild);
      child.replaceWith(frag);
      continue;
    }

    const href = tag === 'A' ? (child.getAttribute('href') || '').trim() : '';
    for (const attr of Array.from(child.attributes)) child.removeAttribute(attr.name);
    if (tag === 'A') {
      if (SAFE_HREF.test(href)) {
        child.setAttribute('href', href);
        child.setAttribute('target', '_blank');
        child.setAttribute('rel', 'noopener noreferrer');
      }
    }
  }
}

export function sanitizeHtml(html) {
  if (typeof DOMParser === 'undefined') return '';
  const body = parse(html);
  clean(body, body.ownerDocument);
  // Drop empty paragraphs left by the editor (<p>&nbsp;</p>).
  for (const p of Array.from(body.querySelectorAll('p'))) {
    if (!p.textContent.replace(/ /g, ' ').trim() && !p.querySelector('br,a')) p.remove();
  }
  return body.innerHTML.replace(/ /g, ' ').trim();
}

export function htmlToText(html) {
  if (html == null) return '';
  if (typeof DOMParser === 'undefined') return String(html);
  return parse(String(html)).textContent.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}
