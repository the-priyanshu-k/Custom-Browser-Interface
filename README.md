# Mochi — Custom Browser Interface

A personalized Chrome New Tab experience designed to make browsing more beautiful, productive and customizable.

## Features

- **Custom New Tab:** Replace Chrome's default New Tab page with the Mochi interface.
- **Workspace Modes:** Working, Gaming and Chill.
- **Custom Wallpapers:** Personalize your browsing background.
- **Smart Search:** Search using your preferred search engine.
- **Shadow Mode:** Open searches in genuine Chrome Incognito windows.
- **Shortcuts:** Access your favourite websites quickly.
- **Bookmarks:** Manage and access saved bookmarks.
- **Widgets:** Personalize your dashboard with useful widgets.
- **Clipboard:** Quickly access clipboard functionality.
- **Gaming News:** Stay updated with gaming news.
- **Weather:** View weather information.
- **Persistent Settings:** Save your preferences and customizations.

## Technology Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- Chrome Extension Manifest V3
- Chrome Extension APIs

## Installation and Development

### Prerequisites

- Node.js
- npm
- Google Chrome

### Install Dependencies

```bash
npm install
```

### Run Development Server

```bash
npm run dev
```

### Build Production Version

```bash
npm run build
```

The production extension files will be generated inside the `dist` folder.

## Install as a Chrome Extension

1. Build the project using `npm run build`.
2. Open Google Chrome.
3. Navigate to `chrome://extensions`.
4. Enable Developer Mode.
5. Click **Load unpacked**.
6. Select the generated `dist` folder.

Mochi will now be available as a Chrome extension.

## Shadow Mode Setup

To use Shadow Mode:

1. Open `chrome://extensions`.
2. Find Mochi and open Details.
3. Enable **Allow in Incognito**.
4. Open an Incognito window and test Shadow Mode.

Chrome requires this permission to be enabled manually.

## Updating the Extension

Whenever the source code is modified:

1. Save your changes.
2. Run `npm run build`.
3. Open `chrome://extensions`.
4. Click the reload icon on Mochi.

## Project Structure

```text
Mochi/
├── public/
│   ├── assets/
│   ├── icons/
│   └── manifest.json
├── src/
│   ├── components/
│   ├── data/
│   ├── extension/
│   ├── utils/
│   └── ...
├── index.html
├── popup.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## Project Identity

**Name:** Mochi

**Product:** Custom Browser Interface

**Platform:** Google Chrome Extension

**Manifest:** Version 3

---

Made with care for a more personal browsing experience.
