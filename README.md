# LXPHERE Technology — Official Website

The public corporate website for LXPHERE Technology.

## Website structure

- `index.html` — corporate homepage and product overview.
- `about.html`, `leadership.html`, `innovation.html`, `our-approach.html`, `our-journey.html` — company information.
- `linksphere.html`, `lxct-game.html`, `lxphere-ai.html`, `faircloud.html` — product and initiative pages.
- `news.html` — public newsroom.
- `contact.html` — public enquiry form.
- `privacy.html`, `terms.html`, `cookies.html`, `responsible-technology.html`, `company-information.html` — trust and legal information.
- `careers.html`, `partnerships.html` — opportunities to work with LXPHERE.
- `admin.html` — owner-only content management interface; excluded from search indexing.

## Shared website assets

- `style.css` — shared visual system and responsive layout.
- `corporate-pages.css` — styles for the corporate information pages.
- `script.js` — navigation, page search, language selector, translation loading, footer links and interactive elements.
- `pages.json` — searchable page directory used by the site search.
- `sitemap.xml` and `robots.txt` — search-engine discovery and crawl guidance.
- `404.html` — branded not-found page.

## Languages

The language selector supports English, French, Arabic, Hausa, Igbo and Yoruba. Non-English translations use the Google Translate website widget. Translation availability and quality depend on that external service; important legal or product information should be reviewed by a fluent human translator before formal publication.

## Content management and Supabase

The owner dashboard uses Supabase Auth and the publishable browser key. Database row-level security restricts owner operations to the designated owner Auth user ID. Public visitors can read published newsroom items and submit contact enquiries; they cannot read the private contact inbox or manage drafts.

The contact form uses the `lxphere-contact-submit` Edge Function. A private database-backed limiter allows up to five submissions per IP address in a ten-minute window. The limiter table and RPC are not accessible to anonymous or ordinary authenticated users. The `lxphere-contact-reply` function requires an authenticated owner session.

**Security rules**
- Never commit Supabase service-role keys, secret keys, email provider keys or passwords to this repository.
- Keep `admin.html` out of the public search index.
- Review Supabase Auth security settings, including leaked-password protection and multi-factor authentication.
- Review the privacy, cookie and terms pages before relying on them as formal legal notices.

## Publishing

The website is hosted with GitHub Pages. Changes committed to the configured publishing branch are published by GitHub Pages. After changing CSS or JavaScript, update the cache-busting query string on the HTML pages when needed.

## Product naming

LXPHERE Technology is the parent company. LinkSphere, LXCT Game, LXPHERE AI and LXCloud are product initiatives within its ecosystem.
