# IFCA Advanced Computing and e-Science website

Static site for <https://advancedcomputing.ifca.es>, built with [Astro](https://astro.build).

## Development

Requires Node.js 22.23.4 or later.

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # type check and build into dist/
npm run preview  # serve dist/
```

## Editing content

| What | Where |
| --- | --- |
| Projects | One Markdown file each in `src/content/projects/`; `order` sets the position |
| Project logos on the home page | `projects` in `src/pages/index.astro` |
| Team | `src/content/team.json`; photos (395×570) in `src/assets/team/` |
| Policies | `src/content/legal/` |
| Other pages | `src/pages/` |
| Menu | `src/data/navigation.ts` |
| Contact details | `src/data/site.ts` |

## Configuration

Copy `.env.example` to `.env`, or set these as repository variables for the deployment:

- `PUBLIC_CONTACT_EMAIL`: address behind the mail icon in the footer. Without it, the icon is hidden.
- `PUBLIC_FORM_ENDPOINT`: URL that receives the two request forms as a `multipart/form-data`
  POST. Without it, the forms are disabled and say so. The endpoint must allow cross-origin
  requests from the site, and has to discard submissions where the `website` field is filled in
  (spam trap), validate the data and send the confirmation email.

## Deployment

In the repository settings, set *Pages → Source* to *GitHub Actions*, then run the
*Deploy to GitHub Pages* workflow.
