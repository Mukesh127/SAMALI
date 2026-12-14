# SAMALI

Suite of Software Applications for Ministry’s Administration, Liaisoning and Interaction — MoSPI.
React 19 + TypeScript + Vite, CSS Modules.

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
npm run lint
```

Node 22 (see `.nvmrc`; Vite needs ^20.19 or >=22.12).

## Environment

Copy `.env.example` to `.env.local` for local work; on Netlify set the same keys under
**Site configuration → Environment variables**, then redeploy (Vite bakes them in at build time).

| Key | Purpose |
|---|---|
| `VITE_API_BASE_URL` | SAMALI API. **Unset = mock sign-in where any credentials work.** |
| `VITE_PARICHAY_LOGIN_URL` | Parichay (NIC SSO) URL for “Login with Parichay”. |

## Deploy to Netlify

Everything is configured in `netlify.toml` (build command, `dist` publish dir, Node 22,
SPA fallback so `/login` etc. load directly, security and cache headers).

- **Git:** push this folder to GitHub/GitLab → Netlify → *Add new site → Import an existing project* → pick the repo. No settings to change.
- **CLI:** `npx netlify-cli deploy --build` (preview), then `--prod`.
- **Drag & drop:** `npm run build`, then drop the `dist/` folder on app.netlify.com/drop. Routing still works (`public/_redirects`), but the security/cache headers from `netlify.toml` don’t apply — prefer Git or CLI.

## Content

- Hero slides, apps, menu links: `src/data/home.ts`
- Banners: `public/banners/` — desktop 2880 × 1680, mobile 1170 × 2280 (see `BannerSlide` in `src/data/home.ts`)
- Original banner PNGs: `design-assets/` (not deployed)
