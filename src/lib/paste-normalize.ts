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

/** Build semantic nodes without interpreting pasted text as HTML. */
function appendInline(doc: Document, parent: Node, text: string): void {
  const patterns =
    /\[([^\]\n]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)|(?:https?:\/\/|mailto:)[^\s]+|\*\*([^*\n]+)\*\*|(?<![\w_])__([^_\n]+)__(?![\w_])|(?<![\w*])\*([^*\n]+)\*(?![\w*])|(?<![\w_])_([^_\n]+)_(?![\w_])/gi;
  let offset = 0;
  for (const match of text.matchAll(patterns)) {
    const index = match.index;
    parent.appendChild(doc.createTextNode(text.slice(offset, index)));
    if (match[1] && match[2]) {
      const link = doc.createElement("a");
      link.setAttribute("href", match[2]);
      appendInline(doc, link, match[1]);
      parent.appendChild(link);
    } else if (match[3] || match[4]) {
      const strong = doc.createElement("strong");
      appendInline(doc, strong, match[3] ?? match[4] ?? "");
      parent.appendChild(strong);
    } else if (match[5] || match[6]) {
      const em = doc.createElement("em");
      em.appendChild(doc.createTextNode(match[5] ?? match[6] ?? ""));
      parent.appendChild(em);
    } else {
      // Consume bare URLs intact: underscores in them are never emphasis.
      parent.appendChild(doc.createTextNode(match[0]));
    }
    offset = index + match[0].length;
  }
  parent.appendChild(doc.createTextNode(text.slice(offset)));
}

function convertPlainParagraphs(doc: Document): void {
  for (const p of Array.from(doc.body.querySelectorAll("p"))) {
    // Real headings, lists, links and emphasis are already semantic. Leave
    // them alone; only plain paragraphs (possibly separated by br) qualify.
    if (p.closest("li, blockquote") || p.querySelector(":not(br)")) continue;
    const lines = p.innerHTML.replace(/<br\s*\/?\s*>/gi, "\n");
    const holder = doc.createElement("div");
    holder.innerHTML = lines;
    const fragment = doc.createDocumentFragment();
    for (const raw of (holder.textContent ?? "").split(/\r?\n/)) {
      const text = raw.trim();
      if (!text) continue;
      const heading = /^(#{1,})\s+(.+)$/.exec(text);
      const task = /^(?:[-*•]\s+)?\[[ x]\]\s+(.*)$/i.exec(text);
      const bullet = /^[-*•]\s+(.*)$/.exec(text);
      const ordered = /^(\d+)[.)]\s+(.*)$/.exec(text);
      const quote = /^>\s+(.*)$/.exec(text);
      let node: HTMLElement;
      let body = text;
      if (heading) {
        node = doc.createElement((heading[1]?.length ?? 0) <= 2 ? "h2" : "h3");
        body = heading[2] ?? "";
      } else if (task || bullet || ordered) {
        node = doc.createElement(ordered ? "ol" : "ul");
        const item = doc.createElement("li");
        appendInline(doc, item, task?.[1] ?? bullet?.[1] ?? ordered?.[2] ?? "");
        node.appendChild(item);
        fragment.appendChild(node);
        continue;
      } else if (quote) {
        node = doc.createElement("blockquote");
        const paragraph = doc.createElement("p");
        appendInline(doc, paragraph, quote[1] ?? "");
        node.appendChild(paragraph);
        fragment.appendChild(node);
        continue;
      } else {
        node = doc.createElement("p");
      }
      appendInline(doc, node, body);
      fragment.appendChild(node);
    }
    p.replaceWith(fragment);
  }

  // Merge adjacent lists of the same kind, ignoring clipboard whitespace.
  for (const list of Array.from(doc.body.querySelectorAll("ul, ol"))) {
    if (!list.parentNode) continue;
    let next = list.nextSibling;
    while (next) {
      if (next.nodeType === 3 && !next.textContent?.trim()) {
        const whitespace = next;
        next = next.nextSibling;
        whitespace.remove();
      } else if (next instanceof Element && next.tagName === list.tagName) {
        while (next.firstChild) list.appendChild(next.firstChild);
        const merged = next;
        next = next.nextSibling;
        merged.remove();
      } else break;
    }
  }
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

  // Conversion is confined to the clipboard; stored content remains JSON/HTML.
  convertPlainParagraphs(doc);

  return doc.body.innerHTML;
}
