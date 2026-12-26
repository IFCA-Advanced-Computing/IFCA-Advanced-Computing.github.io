/** Small BibTeX reader: enough for exports from Zotero, publishers and doi.org. */

export interface BibEntry {
  type: string;
  key: string;
  /** Field values as written in the file, without the outer braces or quotes. */
  fields: Record<string, string>;
  /** The entry as written in the file. */
  source: string;
}

export function parseBibtex(text: string): BibEntry[] {
  const entries: BibEntry[] = [];
  const start = /@(\w+)\s*\{/g;

  for (let match = start.exec(text); match; match = start.exec(text)) {
    const begin = match.index;
    const type = match[1].toLowerCase();
    const end = closingBrace(text, start.lastIndex - 1);
    const body = text.slice(start.lastIndex, end);
    start.lastIndex = end + 1;
    if (['comment', 'preamble', 'string'].includes(type)) continue;

    const comma = body.indexOf(',');
    const key = body.slice(0, comma).trim();
    if (comma < 0 || !key || /[\s={}]/.test(key)) {
      throw new Error(`BibTeX, line ${lineOf(text, begin)}: the @${type} entry has no key`);
    }
    entries.push({
      type,
      key,
      fields: parseFields(body.slice(comma + 1), key),
      source: text.slice(begin, end + 1),
    });
  }
  return entries;
}

function parseFields(body: string, key: string): Record<string, string> {
  const fields: Record<string, string> = {};
  let rest = body.trim();
  while (rest) {
    const name = /^([\w-]+)\s*=\s*/.exec(rest);
    if (!name) throw new Error(`BibTeX, entry "${key}": cannot read "${rest.slice(0, 40)}"`);
    rest = rest.slice(name[0].length);

    let length: number;
    let value: string;
    if (rest[0] === '{') {
      length = closingBrace(rest, 0) + 1;
      value = rest.slice(1, length - 1);
    } else if (rest[0] === '"') {
      length = closingQuote(rest, key) + 1;
      value = rest.slice(1, length - 1);
    } else {
      value = /^[^,\s]*/.exec(rest)![0];
      length = value.length;
    }
    fields[name[1].toLowerCase()] = value.replace(/\s+/g, ' ').trim();
    rest = rest.slice(length).trimStart();
    if (rest && rest[0] !== ',') {
      throw new Error(`BibTeX, entry "${key}": comma missing after "${name[1]}"`);
    }
    rest = rest.slice(1).trimStart();
  }
  return fields;
}

function closingBrace(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '\\') i++;
    else if (text[i] === '{') depth++;
    else if (text[i] === '}' && --depth === 0) return i;
  }
  throw new Error(`BibTeX, line ${lineOf(text, open)}: "{" is never closed`);
}

function closingQuote(text: string, key: string): number {
  let depth = 0;
  for (let i = 1; i < text.length; i++) {
    if (text[i] === '\\') i++;
    else if (text[i] === '{') depth++;
    else if (text[i] === '}') depth--;
    else if (text[i] === '"' && depth === 0) return i;
  }
  throw new Error(`BibTeX, entry "${key}": a quote is never closed`);
}

const lineOf = (text: string, index: number) => text.slice(0, index).split('\n').length;

const accents: Record<string, string> = {
  "'": '\u0301',
  '`': '\u0300',
  '^': '\u0302',
  '"': '\u0308',
  '~': '\u0303',
  '=': '\u0304',
  '.': '\u0307',
  c: '\u0327',
  v: '\u030c',
  u: '\u0306',
  H: '\u030b',
  r: '\u030a',
  k: '\u0328',
};

const symbols: Record<string, string> = {
  i: 'ı', j: 'ȷ', l: 'ł', L: 'Ł', o: 'ø', O: 'Ø', ss: 'ß', ae: 'æ', AE: 'Æ', aa: 'å', AA: 'Å',
  textendash: '–', textemdash: '—', textbar: '|', textless: '<', textgreater: '>', textbackslash: '\\',
};

/** Turns LaTeX accents, escapes and braces into plain text. */
export function plainText(latex: string): string {
  return latex
    .replace(
      /\\(?:(['`^"~=.])\s*|([cvuHrk])(?:\s+|(?=\{)))(?:\{\\?(\p{L})\}|\\?(\p{L}))/gu,
      (_, mark, command, inBraces, bare) =>
        ((inBraces ?? bare) + accents[mark ?? command]).normalize('NFC'),
    )
    .replace(/\\([A-Za-z]+)\s*(?:\{\})?/g, (all, name) => symbols[name] ?? all)
    .replace(/\\([&%$#_{}])/g, (_, char) => (char === '{' ? '\u0001' : char === '}' ? '\u0002' : char))
    .replace(/[{}]/g, '')
    .replace(/\u0001/g, '{')
    .replace(/\u0002/g, '}')
    .replace(/---/g, '—')
    .replace(/--/g, '–')
    .replace(/~/g, ' ')
    .trim();
}

export interface Name {
  given: string;
  family: string;
}

/** Splits an `author` field. Names in braces, such as consortia, stay whole. */
export function parseNames(field: string): { names: Name[]; others: boolean } {
  const parts: string[] = [];
  let depth = 0;
  let part = '';
  for (const word of field.split(/\s+/)) {
    if (word === 'and' && depth === 0) {
      parts.push(part);
      part = '';
      continue;
    }
    depth += (word.match(/(?<!\\)\{/g)?.length ?? 0) - (word.match(/(?<!\\)\}/g)?.length ?? 0);
    part += (part && ' ') + word;
  }
  parts.push(part);

  const names = parts.filter((name) => name && name !== 'others').map((name): Name => {
    if (/^\{[^{}]*\}$/.test(name)) return { given: '', family: plainText(name) };
    const [family, ...given] = name.split(',').map(plainText);
    if (given.length) return { given: given.at(-1)!, family };
    const words = family.split(' ');
    return { family: words.pop()!, given: words.join(' ') };
  });
  return { names, others: parts.includes('others') };
}
