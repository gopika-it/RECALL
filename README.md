# RECALL

### Everything You Learn, Connected.

RECALL is a full-stack, AI-assisted learning platform designed to transform how students capture, understand, organize, and retain information.

Built using React, Express, PostgreSQL, and pgvector, RECALL combines AI-powered learning assistance with personalized knowledge management to create a smarter learning experience.

## Live Website

**[RECALL – Live Website](https://recall-web-mauve.vercel.app/)**

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | PostgreSQL, pgvector |
| AI Integration | Groq API |
| Frontend Deployment | Vercel |
| Backend Deployment | Render |
| Database Hosting | Neon PostgreSQL |
| Mobile Framework | Capacitor |
| Version Control | Git, GitHub |

## Project Structure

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
│
├── backend/
│   ├── src/
│   ├── uploads/
│   ├── package.json
│   ├── package-lock.json
│   └── .env.example
│
├── database/
│   ├── migrations/
│   └── docker-compose.yml
│
├── docs/
│   └── BACKEND.md
│
├── scripts/
│   └── dev-all.mjs
│
├── .gitignore
└── package.json
```

## Core Features

- **AI-Powered Learning:** Generate meaningful learning content using AI.
- **Smart Summaries:** Convert learning materials into concise summaries.
- **AI Tutor:** Interact with uploaded learning materials and receive contextual explanations.
- **Flashcards:** Create and review flashcards for effective revision.
- **Quizzes:** Test understanding through AI-assisted assessments.
- **Learning Library:** Organize and manage uploaded learning materials.
- **Revision Planning:** Track learning progress and improve retention.
- **Multi-format Support:** Work with PDFs, notes, images, screenshots, videos, and web pages.

## Deployment Architecture

RECALL uses a separated frontend and backend deployment architecture.

| Component | Platform | Purpose |
|---|---|---|
| Frontend | Vercel | Hosts the React application |
| Backend | Render | Hosts the Express.js API |
| Database | Neon | Managed PostgreSQL database |
| Vector Search | pgvector | Supports vector-based data operations |

### Production URLs

**Frontend:**
https://recall-web-mauve.vercel.app/

**Backend:**
https://recall-backend-iwp9.onrender.com

**Backend API Base URL:**
https://recall-backend-iwp9.onrender.com/api

## Prerequisites

To run RECALL locally, make sure you have:

- Node.js 20 or later
- npm
- PostgreSQL with pgvector
- Docker (optional, for local PostgreSQL setup)

## Local Development Setup

### 1. Clone the Repository

```bash
git clone https://github.com/gopika-it/RECALL.git
cd RECALL
```

### 2. Install Dependencies

Install frontend dependencies:

```powershell
npm install --prefix frontend
```

Install backend dependencies:

```powershell
npm install --prefix backend
```

### 3. Configure Environment Variables

Copy the backend environment template:

```powershell
Copy-Item backend\.env.example backend\.env
```

Configure the required database credentials, JWT secrets, and AI provider API keys inside `backend/.env`.

For frontend API configuration, copy:

```powershell
Copy-Item frontend\.env.example frontend\.env
```

Configure the API URL as:

```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Database Setup

Start PostgreSQL with pgvector using Docker:

```powershell
docker compose -f database/docker-compose.yml up -d
```

Run database migrations:

```powershell
npm run backend:migrate
```

### 5. Start the Application

Start both frontend and backend:

```powershell
npm run dev
```

Alternatively, start them separately:

**Frontend:**

```powershell
npm run frontend:dev
```

**Backend:**

```powershell
npm run backend:dev
```

### Local Development URLs

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend | http://localhost:5000 |

## Production Configuration

The deployed frontend communicates with the production backend through the following environment variable:

```env
VITE_API_URL=https://recall-backend-iwp9.onrender.com/api
```

The backend uses Neon PostgreSQL with pgvector for production database operations.

Production environment variables and credentials are configured through the respective hosting platforms.

## Build and Validation

Build the frontend:

```powershell
npm run frontend:build
```

Run tests:

```powershell
npm test
```

## Security

- Database credentials and API keys are stored in environment variables.
- JWT secrets are maintained on the backend.
- Production secrets are configured through hosting platform environment settings.
- Environment files containing sensitive information are excluded from version control.
- Frontend environment variables must never contain private API keys or database credentials.

## Future Enhancements

- Further improvements to the mobile application.
- Enhanced AI-powered learning recommendations.
- Improved learning analytics and progress tracking.
- Additional personalized revision features.

---

**RECALL**  
*Learn Smarter. Remember Better.*
