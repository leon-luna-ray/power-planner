# Power Planner

[![Deploy](https://github.com/leon-luna-ray/power-planner/actions/workflows/deploy.yml/badge.svg?branch=master)](https://github.com/leon-luna-ray/power-planner/actions/workflows/deploy.yml)

A Windows 95-style weekly planner: a window of notes for each day of the week.

[🚀 https://power-planner.rayluna.dev/](https://power-planner.rayluna.dev/)

![Power Planner](./public/images/power-planner-2.png)

## Features

- **Week view:** open any day of the current week in its own window. Today's opens by default.
- **Daily notes:** write, save and delete a note for each day.
- **Calendar:** File → Open date marks the days that have notes and opens notes from other weeks.
- **Languages:** switch between English and Japanese in the Options menu.
- **Bookmarkable view:** open days are kept in the URL, so a reload or bookmark brings back the same windows.

Notes are saved in your browser's IndexedDB, and your language in its local storage. They stay on your device and don't sync between browsers.

## Setup

You need the Node version in `.nvmrc`. [Corepack](https://github.com/nodejs/corepack) provides Yarn.

```sh
nvm install
npm install -g corepack
corepack enable
yarn install
yarn dev
```

Run the tests with `yarn test`.

## Technologies

- Alpine.js
- TypeScript
- Vite and Vitest
- Tailwind CSS
- Dexie (IndexedDB)
- Cloudflare Pages
- GitHub Actions

## Links

- Live site: [https://power-planner.rayluna.dev/](https://power-planner.rayluna.dev/)
- Backup: [https://power-planner.pages.dev/](https://power-planner.pages.dev/)
- Repo: [https://github.com/leon-luna-ray/power-planner](https://github.com/leon-luna-ray/power-planner)
- About: [https://rayluna.dev/projects/power-planner](https://rayluna.dev/projects/power-planner)

## Contact

Author: Ray Luna

- E-Mail: leon.luna.ray@gmail.com
- GitHub: [leon-luna-ray](https://github.com/leon-luna-ray)
- Website: [https://www.rayluna.dev/](https://www.rayluna.dev/)
