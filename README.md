<div align="center">
  <img src="public/logo.png" width="100" alt="RepLog Logo">

  # RepLog

  **Log your fitness journey — workouts, exercises, and goals in one place.**

  ![Next.js](https://img.shields.io/badge/node-%3E%3D24-green)
  ![Stack](https://img.shields.io/badge/stack-Next.js%20%2B%20SQLite-blueviolet)
  ![TypeScript](https://img.shields.io/badge/language-TypeScript-blue)
</div>

---

## Features

- **Dashboard** — Weekly stats, active goal rings, and recent workout history at a glance
- **Exercise Library** — Browse 100 exercises, filterable by body part, difficulty, category, and equipment
- **Workouts** — Build and manage reusable workout templates with sets, reps, and weight
- **Week Schedule** — Plan your training week by assigning workouts to specific days
- **Goals** — Set goals with targets and deadlines
- **History** — Review all past workout sessions
- **Profile** — Manage your personal metrics and avatar

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v24 or higher
- [npm](https://www.npmjs.com/)

### 1. Install dependencies

```bash
npm install
```

### 2. Run the app

```bash
npm run dev
```

Open your browser at **http://localhost:3000/**

The SQLite database (`replog.db`) is created automatically on first run.

---

## Scripts

| Command         | Description                            |
|-----------------|----------------------------------------|
| `npm run dev`   | Start the development server           |
| `npm run build` | Build the app for production           |
| `npm start`     | Start the production server            |
| `npm run lint`  | Run ESLint                             |

---

## Tech Stack

| Layer        | Technology                        |
|--------------|-----------------------------------|
| Framework    | Next.js 16 (App Router)           |
| Language     | TypeScript                        |
| Styling      | Tailwind CSS                      |
| Database     | SQLite via better-sqlite3         |
| Auth         | bcryptjs                          |
| Build Tool   | Turbopack                         |