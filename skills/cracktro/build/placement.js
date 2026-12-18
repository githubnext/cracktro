const PLACEMENT = /<meta name="cracktro-slide-placement" content="([^"]*)">\r?\n?/;

/** @param {string} html */
export function readPlacement(html) {
  const content = PLACEMENT.exec(html)?.[1];
  return content ? JSON.parse(decodeURIComponent(content)) : {};
}

/**
 * @param {string} html
 * @param {object} placement
 */
export function writePlacement(html, placement) {
  const tag = `<meta name="cracktro-slide-placement" content="${encodeURIComponent(JSON.stringify(placement))}">`;
  const eol = html.includes("\r\n") ? "\r\n" : "\n";
  if (PLACEMENT.test(html)) return html.replace(PLACEMENT, () => tag + eol);
  if (!/<\/head>/i.test(html)) throw new Error("index.html needs a head for saved slide placement");
  return html.replace(/<\/head>/i, close => eol + tag + eol + close);
}
