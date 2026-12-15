# RECALL

RECALL is a full-stack, AI-assisted learning platform built with React, Express, PostgreSQL, and pgvector.

## Project structure

```text
RECALL/
├── frontend/
│   ├── src/
│   ├── android/
│   ├── public/
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── capacitor.config.ts
├── backend/
│   ├── src/
│   ├── uploads/
│   ├── package.json
│   ├── package-lock.json
│   └── .env.example
├── database/
│   ├── migrations/
│   └── docker-compose.yml
├── docs/
│   └── BACKEND.md
├── scripts/
│   └── dev-all.mjs
├── .gitignore
└── package.json
```

## Prerequisites

- Node.js 20 or later
- npm
- PostgreSQL with pgvector
- Docker, optionally, for the local PostgreSQL container

## Configuration

Copy the backend environment template and supply real local values:

```powershell
Copy-Item backend\.env.example backend\.env
```

Never commit `backend/.env` or API keys.

For frontend-only API overrides, copy `frontend/.env.example` to `frontend/.env`.

## Install dependencies

```powershell
npm install --prefix frontend
npm install --prefix backend
```

## Database

Start PostgreSQL with pgvector:

```powershell
docker compose -f database/docker-compose.yml up -d
```

Run migrations:

```powershell
npm run backend:migrate
```

## Run the application

Start both applications:

```powershell
npm run dev
```

Or start them separately:

```powershell
npm run frontend:dev
npm run backend:dev
```

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5000`

## Build and validation

```powershell
npm run frontend:build
npm test
```

## Security

Keep database credentials, JWT secrets, and AI provider keys in `backend/.env`. Never expose secrets through frontend environment variables or source files.
