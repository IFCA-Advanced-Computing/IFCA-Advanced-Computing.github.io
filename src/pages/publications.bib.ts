import source from '../content/publications.bib?raw';

export const GET = () => new Response(source, { headers: { 'Content-Type': 'application/x-bibtex; charset=utf-8' } });
