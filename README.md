# BuckMyRide — Car Modification & Repair Tracker

A mobile-first, installable Progressive Web App (PWA) for tracking your vehicles, modifications, repairs, parts, garages, notes, and multi-currency spend — stored locally in **IndexedDB** behind a cloud-ready `StorageAdapter`.

## Key Features
- **Local Accounts:** Sign up, sign in, sign out, and full cascading **Delete Account & All Data** (salted PBKDF2 hashing via Web Crypto API).
- **Vehicle Garage:** Add multiple vehicles with background pictures (auto-compressed for IndexedDB), name, make, model, and year; edit or remove anytime.
- **Repair & Modification Logs:** Track title, type (Modification / Repair), status (`To-Do`, `In-Progress`, `Done`), price, garage, multiple parts tags, date, and additional notes (with quick inline note editing).
- **Vendor Price Comparison (To-Do):** Add multiple vendor/garage price quotes on `To-Do` items (with automatic "Best Price" highlighting and price ranges). Switching to `In-Progress` or `Done` requires selecting one of your listed quotes, locking in the winning vendor and price while preserving quote history.
- **Multi-Currency:** Highlights **USD (`$`)** and **KES (`KSh`)**, plus **GBP (`£`)**, **EUR (`€`)**, CAD, AUD, JPY, ZAR, UGX, TZS, NGN, and AED.
- **Filtering & Sorting:** Filter by price range, currency, garage, parts, status, and type.
- **Portability:** Export & import full JSON backups (Merge or Replace) to transfer between devices or share a build.

## Local Development
```bash
npm install
npm run dev
```

## Testing & Production Build
```bash
npm test
npm run build
```

## Deploying to GitHub Pages (or Migrating Anywhere)
This project uses relative asset paths (`base: './'` in `vite.config.ts`) and client-side state routing, so the built `dist/` bundle works on **GitHub Pages subpaths** (e.g., `https://<user>.github.io/buckmyride/`) as well as root domains on **Cloudflare Pages**, **Netlify**, or **Vercel** with zero config changes.

### GitHub Pages Setup
1. Push this repository to GitHub with branch `main`.
2. In GitHub repo settings, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. The included `.github/workflows/deploy.yml` automatically runs tests, builds `dist/`, and deploys on every push to `main`.

### Upgrading to Cloud Sync Later
All data access goes through the `StorageAdapter` interface in `src/types/models.ts`. To enable multi-device cloud sync later, implement a `SupabaseAdapter` or `FirebaseAdapter` conforming to `StorageAdapter` and swap the export in `src/storage/localAdapter.ts`.
