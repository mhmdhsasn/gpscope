# GP Scope — Offline Bilingual Clinical Reference & Bedside Support

**GP Scope** is an offline-capable, mobile-first Progressive Web App (PWA) designed for junior doctors, ER residents, and general practitioners in Egypt. Built with an **Editorial Clinical UI** inspired by print medical compendia and Amboss.

## Tech Stack
- **Framework:** React 18 + TypeScript + Vite
- **Styling:** Tailwind CSS using **100% CSS Logical Properties** (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `border-s-*`, `border-e-*`, `text-start`, `text-end`) for instant, layout-symmetric English (`LTR`) ↔ Arabic (`RTL`) switching.
- **Offline Storage & Caching:** `dexie` + `dexie-react-hooks` (IndexedDB for bookmarked protocols and recent clinical searches) + `vite-plugin-pwa` (Workbox precaching + Google Fonts offline runtime cache).
- **Typography:** `Newsreader` (editorial wordmark), `Inter` (English UI), and `IBM Plex Sans Arabic` (Arabic UI).

## Getting Started

```bash
npm install
npm run dev
```

To build and preview the offline production PWA bundle:

```bash
npm run build
npm run preview
```

## Extending Clinical Content

- **Add Protocols:** Append entries adhering to `ClinicalCase` (`src/types/clinical.ts`) inside `src/data/cases.json`. New protocols automatically appear in real-time search, their respective Clinical Department, and the Egyptian Drug Index (`drugs`).
- **Add Workbench Tools:** Register metadata in `src/data/toolsRegistry.ts` and mount the interactive component in `src/components/ToolsTab.tsx`.
