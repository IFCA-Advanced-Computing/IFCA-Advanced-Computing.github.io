import { getCollection } from 'astro:content';
import source from '../content/publications.bib?raw';
import { type BibEntry, type Name, parseBibtex, parseNames, plainText } from '../lib/bibtex';

export type Type = 'Article' | 'Conference' | 'Book chapter' | 'Preprint' | 'Thesis' | 'Talk';

export interface Publication {
  key: string;
  type: Type;
  title: string;
  authors: { name: string; member: boolean }[];
  /** Authors left out of `authors`; `true` when their number is unknown. */
  others: number | true;
  venue: string;
  year: number;
  links: { label: string; href: string }[];
  bibtex: string;
}

/** Longer author lists show the first few, then the members of the group. */
const MAX_AUTHORS = 12;
const FIRST_AUTHORS = 3;

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const words = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean);

const team = (await getCollection('team')).map(({ data }) => ({
  given: words(data.name)[0],
  surname: words(data.surname)[0],
}));

/** Publications write the same person in many ways: "García, Álvaro López", "López-García, Alvaro"… */
function isMember({ given, family }: Name): boolean {
  const all = [...words(given), ...words(family)];
  // An initial is only enough next to two surnames: "A. López García", but not "A. López".
  const initial = words(family).length > 1 && /^\p{L}\.?$/u.test(given) && words(given)[0];
  return team.some(
    (member) =>
      all.includes(member.surname) && (all.includes(member.given) || member.given[0] === initial),
  );
}

function typeOf({ type, fields }: BibEntry): Type {
  if (fields.eprint && !fields.journal) return 'Preprint';
  if (/^(arxiv|biorxiv|medrxiv)/i.test(fields.publisher ?? '')) return 'Preprint';
  if (type === 'article') return 'Article';
  if (type === 'inproceedings' || type === 'conference') return 'Conference';
  if (type === 'incollection' || type === 'inbook') return 'Book chapter';
  if (type.endsWith('thesis')) return 'Thesis';
  return 'Talk';
}

function venueOf({ fields }: BibEntry): string {
  const volume = [fields.volume, fields.number && `(${fields.number})`].filter(Boolean).join('');
  const venue =
    fields.journal ?? fields.booktitle ?? fields.howpublished ?? fields.school ?? fields.publisher ?? '';
  return plainText([[venue, fields.journal && volume].filter(Boolean).join(' '), fields.pages].filter(Boolean).join(', '));
}

function linksOf({ fields }: BibEntry) {
  const links = [];
  if (fields.doi) links.push({ label: 'DOI', href: `https://doi.org/${encodeURI(plainText(fields.doi))}` });
  if (fields.eprint) links.push({ label: 'arXiv', href: `https://arxiv.org/abs/${fields.eprint}` });
  if (fields.url) links.push({ label: 'Link', href: fields.url.replace(/\\([#%&_~])/g, '$1') });
  return links;
}

/** Stops the build with a list of everything that needs fixing. */
function check(entries: BibEntry[]) {
  const problems: string[] = [];
  const seen = new Map<string, string>();
  for (const { key, fields } of entries) {
    for (const field of ['title', 'author', 'year']) {
      if (!fields[field]) problems.push(`"${key}" has no ${field}`);
    }
    if (fields.year && !/^\d{4}$/.test(fields.year)) problems.push(`"${key}" has a wrong year: ${fields.year}`);
    if (fields.doi && !/^10\.\d+\//.test(fields.doi)) {
      problems.push(`"${key}": the DOI must start with "10.", not be a link`);
    }
    if (fields.url && !/^https?:\/\//.test(fields.url)) problems.push(`"${key}" has a wrong url: ${fields.url}`);
    for (const id of [`key ${key}`, fields.doi && `DOI ${fields.doi.toLowerCase()}`]) {
      if (!id) continue;
      if (seen.has(id)) problems.push(`"${key}" and "${seen.get(id)}" have the same ${id}`);
      seen.set(id, key);
    }
  }
  if (problems.length) throw new Error(`src/content/publications.bib:\n- ${problems.join('\n- ')}`);
}

const entries = parseBibtex(source);
check(entries);

const month = ({ fields }: BibEntry) => MONTHS.indexOf((fields.month ?? '').slice(0, 3).toLowerCase());

/** Newest first. */
export const publications: Publication[] = entries
  .sort(
    (a, b) =>
      Number(b.fields.year) - Number(a.fields.year) ||
      month(b) - month(a) ||
      plainText(a.fields.title).localeCompare(plainText(b.fields.title), 'en'),
  )
  .map((entry) => {
    const { names, others } = parseNames(entry.fields.author);
    const all = names.map((name) => ({
      name: [name.given, name.family].filter(Boolean).join(' '),
      member: isMember(name),
    }));
    const authors =
      all.length > MAX_AUTHORS ? all.filter(({ member }, index) => member || index < FIRST_AUTHORS) : all;
    return {
      key: entry.key,
      type: typeOf(entry),
      title: plainText(entry.fields.title),
      authors,
      others: others || all.length - authors.length,
      venue: venueOf(entry),
      year: Number(entry.fields.year),
      links: linksOf(entry),
      bibtex: entry.source,
    };
  });
