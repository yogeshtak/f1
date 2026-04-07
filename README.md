# F1 Dashboard

A React-based Formula 1 dashboard powered by the [OpenF1 API](https://openf1.org). Browse race results, driver stats, car telemetry, pit strategies, weather, team radio, and race control events for any session from 2023 onwards.

## Prerequisites

- [Node.js](https://nodejs.org) v18 or later
- npm v9 or later

## Getting Started

```bash
# Clone the repo
git clone https://github.com/yogeshtak/f1.git
cd f1

# Install dependencies
npm install

# Start the dev server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server (default port 5173) |
| `npm run dev -- --port 3000` | Start on a custom port |
| `npm run build` | Build for production |
| `npm run preview` | Preview the production build locally |

## Features

| Tab | Description |
|---|---|
| **Race Overview** | Final standings, fastest lap highlights, position-by-lap chart |
| **Driver Stats** | Compare up to 3 drivers — lap times, sector analysis, speed trap scatter |
| **Car Telemetry** | Speed, throttle, brake, gear, and DRS traces per lap with driver comparison |
| **Pit Strategy** | Visual tyre strategy timeline with compound colors, pit stop durations, stint details |
| **Weather** | Air/track temperature, wind, humidity, and rainfall charts over session time |
| **Team Radio** | Audio playback for every radio message, grouped by driver |
| **Race Control** | Flag and incident timeline (yellow, red, safety car, etc.) with category filters |

## Data Source

All data is fetched from the public [OpenF1 API](https://api.openf1.org/v1). No API key is required for historical data (2023 season onwards). The API is rate-limited to 3 requests/second on the free tier.

## Tech Stack

- [React 18](https://react.dev) + [TypeScript](https://www.typescriptlang.org)
- [Vite](https://vitejs.dev) — build tool
- [TanStack Query](https://tanstack.com/query) — data fetching and caching
- [Recharts](https://recharts.org) — charts and visualizations
- [Tailwind CSS](https://tailwindcss.com) — styling
- [Lucide React](https://lucide.dev) — icons