/**
 * Normalize HTML pasted from Google Docs, Word or web pages before TipTap
 * parses it. Runs in the browser (and in jsdom tests) via DOMParser.
 *
 * - Unwraps the Google Docs wrapper <b style="font-weight:normal"
 *   id="docs-internal-guid-…"> so a whole paste does not become bold.
 * - Keeps real emphasis: spans/b with font-weight 600–900 become <strong>,
 *   font-style italic becomes <em>.
 * - Maps h1 → h2 and h4–h6 → h3 (the editor only allows levels 2 and 3).
 * - Strips every attribute except a[href], removing fonts, colors, sizes,
 *   spacing, classes and ids.
 * - Converts non-breaking spaces to normal spaces and drops empty spacer
 *   paragraphs.
 */

function unwrap(el: Element): void {
  const parent = el.parentNode;
  if (!parent) return;
  while (el.firstChild) parent.insertBefore(el.firstChild, el);
  parent.removeChild(el);
}

function numericWeight(el: HTMLElement): number {
  const raw = el.style.fontWeight;
  if (raw === "bold" || raw === "bolder") return 700;
  const n = Number.parseInt(raw, 10);
  return Number.isNaN(n) ? 400 : n;
}

export function normalizePastedHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");

  // 1. Google Docs wraps the whole paste in a "not bold" <b>. Remove the
  //    wrapper, keep the content.
  for (const el of Array.from(doc.querySelectorAll('b[id^="docs-internal-guid"]'))) {
    unwrap(el);
  }

  // 2. Headings: only h2 and h3 exist in articles.
  for (const h of Array.from(doc.querySelectorAll("h1, h4, h5, h6"))) {
    const replacement = doc.createElement(h.tagName === "H1" ? "h2" : "h3");
    replacement.innerHTML = h.innerHTML;
    h.replaceWith(replacement);
  }

  // 3. Turn inline styles into semantic tags before attributes are stripped.
  for (const el of Array.from(doc.querySelectorAll("b, span"))) {
    const htmlEl = el as HTMLElement;
    const bold = numericWeight(htmlEl) >= 600;
    const italic = htmlEl.style.fontStyle === "italic";

    if (el.tagName === "B") {
      // A <b> is bold by default; only unwrap it when an explicit inline
      // style says it is not (Google's wrapper style).
      if (htmlEl.style.fontWeight && !bold) unwrap(el);
      continue;
    }

    if (!bold && !italic) {
      unwrap(el);
      continue;
    }

    const fragment = doc.createDocumentFragment();
    let container: Node = fragment;
    if (bold) {
      const strong = doc.createElement("strong");
      fragment.appendChild(strong);
      container = strong;
    }
    if (italic) {
      const em = doc.createElement("em");
      container.appendChild(em);
      container = em;
    }
    while (el.firstChild) container.appendChild(el.firstChild);
    el.replaceWith(fragment);
  }

  // 4. Strip every attribute except link hrefs.
  for (const el of Array.from(doc.body.querySelectorAll("*"))) {
    for (const attr of Array.from(el.attributes)) {
      if (!(el.tagName === "A" && attr.name === "href")) el.removeAttribute(attr.name);
    }
  }

  // 5. Non-breaking spaces become normal spaces.
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode as Text);
  for (const node of textNodes) {
    node.data = node.data.replace(/\u00A0/g, " ");
  }

  // 6. Drop empty spacer paragraphs.
  for (const p of Array.from(doc.body.querySelectorAll("p"))) {
    if (!p.textContent?.trim()) p.remove();
  }

  return doc.body.innerHTML;
}
