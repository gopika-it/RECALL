# RECALL – Backend

**Everything You Learn, Connected.**

RECALL is an AI-powered learning platform designed to help students capture, understand, connect, test, and remember what they learn.

This repository contains the backend implementation of RECALL. It provides authentication, material management, AI-powered content processing, knowledge extraction, quiz generation, progress tracking, and personalized revision.

---

## 1. Overview

The RECALL backend is responsible for:

- User registration, login, and authentication.
- Secure management of learning materials.
- Uploading and processing PDFs, notes, and supported files.
- Extracting text and identifying important concepts.
- Generating embeddings for semantic search.
- Building knowledge cards and concept relationships.
- Providing AI-powered, material-grounded answers.
- Generating quizzes from uploaded learning materials.
- Tracking quiz performance and learning progress.
- Identifying weak topics for focused revision.

---

## 2. Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | Backend runtime |
| Express.js | REST API framework |
| TypeScript | Type-safe backend development |
| PostgreSQL | Relational database |
| pgvector | Vector storage and similarity search |
| Groq / Gemini | AI model integration |
| JWT | User authentication |
| bcrypt | Password hashing |
| Multer | File upload handling |
| PDF.js | PDF text extraction |
| dotenv | Environment variable management |

---

## 3. Backend Architecture

The backend follows a modular architecture that separates routes, controllers, services, configuration, and database operations.

```text
backend/
│
├── migrations/
│   └── 001_init.sql
│
├── src/
│   │
│   ├── config/
│   │   ├── db.ts
│   │   ├── env.ts
│   │   └── migrate.ts
│   │
│   ├── controllers/
│   │   ├── authController.ts
│   │   ├── dashboardController.ts
│   │   ├── learningController.ts
│   │   ├── materialsController.ts
│   │   └── quizController.ts
│   │
│   ├── middleware/
│   │   ├── auth.ts
│   │   └── errorHandler.ts
│   │
│   ├── routes/
│   │   └── index.ts
│   │
│   ├── services/
│   │   ├── embeddingService.ts
│   │   ├── extractor.ts
│   │   ├── processor.ts
│   │   ├── knowledgeService.ts
│   │   ├── llmService.ts
│   │   ├── progressService.ts
│   │   ├── quizService.ts
│   │   └── chatService.ts
│   │
│   ├── utils/
│   │   └── mappers.ts
│   │
│   ├── uploads/
│   │
│   ├── app.ts
│   └── server.ts
│
├── .env.example
├── package.json
├── package-lock.json
└── README.md
```

*Note: The structure above describes the main backend components. Individual files may change as development progresses.*

---

## 4. Prerequisites

Before setting up the backend, install:

- Node.js 20 or later.
- npm.
- PostgreSQL 17.
- PostgreSQL pgvector extension.
- Git.

An API key from the configured AI provider is required for AI-powered functionality.

---

## 5. Installation and Setup

### Step 1: Clone the Repository

```bash
git clone https://github.com/gopika-it/RECALL.git
```

Navigate to the backend directory:

```bash
cd RECALL/backend
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment Variables

The project uses the root-level `.env` file for backend configuration.

Navigate to the project root and copy the example file:

```bash
cd ..
```

On Windows:

```powershell
Copy-Item .env.example .env
```

On macOS/Linux:

```bash
cp .env.example .env
```

Open the root `.env` file and configure the required values.

Example configuration:

```env
PORT=5000
CLIENT_URL=http://localhost:3000

DATABASE_URL=postgresql://postgres:YOUR_DATABASE_PASSWORD@localhost:5432/recall

JWT_SECRET=YOUR_LONG_RANDOM_JWT_SECRET
JWT_EXPIRES_IN=7d

LLM_PROVIDER=groq
LLM_API_KEY=YOUR_AI_PROVIDER_API_KEY
LLM_MODEL=YOUR_SUPPORTED_MODEL_NAME

EMBEDDING_MODEL=text-embedding-004
EMBEDDING_DIMENSIONS=768

ALLOW_GENERAL_FALLBACK=false

UPLOAD_DIR=uploads
MAX_UPLOAD_MB=50

OCR_ENABLED=true
```

**Important:**
- Replace all placeholder values with your actual configuration.
- Use a strong, randomly generated JWT secret.
- Never upload `.env` to GitHub.
- Never expose API keys or database credentials in frontend code.
- Configure the AI provider and model according to the backend's supported provider implementation.
- Gemini can be configured using `GEMINI_API_KEY` when the implementation uses that fallback.

---

## 6. Database Configuration

RECALL uses PostgreSQL with the pgvector extension.

### Step 1: Create the Database

Open PostgreSQL and execute:

```sql
CREATE DATABASE recall;
```

Connect to the database:

```sql
\c recall
```

### Step 2: Enable pgvector

Execute:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

Verify the extension:

```sql
SELECT * FROM pg_extension WHERE extname = 'vector';
```

### Step 3: Configure Database Connection

Update the `DATABASE_URL` value in the root `.env` file.

Example:

```env
DATABASE_URL=postgresql://postgres:YOUR_DATABASE_PASSWORD@localhost:5432/recall
```

The backend uses this connection to access PostgreSQL and perform database operations.

### Step 4: Run Database Migrations

The backend includes a migration script that initializes the required database structure.

From the backend directory:

```bash
npm run migrate
```

The backend startup process also runs the configured migration and checks the database and pgvector connection.

---

## 7. Running the Backend

Navigate to the backend directory:

```bash
cd backend
```

### Development Mode

```bash
npm run dev
```

### Start the Backend

```bash
npm start
```

### Run Database Migrations

```bash
npm run migrate
```

By default, the backend runs at:

```text
http://localhost:5000
```

The frontend communicates with the backend through its REST API.

---

## 8. API Overview

The backend exposes REST API endpoints for the different modules of RECALL.

| Module | Responsibility |
|---|---|
| Authentication | Registration, login, logout, and user details |
| Dashboard | Learning statistics and recent activity |
| Materials | Uploading, retrieving, processing, and deleting materials |
| Learning | Knowledge cards, concepts, and knowledge graph |
| AI Tutor | Material-grounded question answering and chat history |
| Quiz | Quiz generation, submission, and performance tracking |
| Focused Revision | Identifying weak topics and generating targeted revision questions |
| Preferences | Managing user learning preferences |

All user-specific operations use authenticated requests where required.

For the exact endpoint paths and request formats, refer to the route definitions in:

```text
src/routes/index.ts
```

---

## 9. Core Backend Workflows

### 9.1 Authentication

RECALL uses JWT-based authentication.

- User passwords are hashed using bcrypt.
- Successful authentication generates a JWT.
- Protected endpoints validate the user's authentication token.
- User-specific learning data is associated with the authenticated account.

### 9.2 Learning Material Processing

The material processing workflow follows these steps:

1. The user uploads a learning material.
2. The backend validates the uploaded file.
3. The material is stored and registered.
4. The extraction service extracts supported content.
5. The processing service identifies important concepts.
6. The embedding service generates vector representations where configured.
7. Extracted concepts and relationships are saved.
8. The frontend displays the processed material and generated knowledge information.

### 9.3 Knowledge Cards and Knowledge Graph

The knowledge service works with extracted concepts and their relationships.

It supports:

- Identifying concepts from learning materials.
- Creating knowledge cards.
- Storing concept relationships.
- Retrieving knowledge information.
- Supporting knowledge graph visualization.

### 9.4 AI Tutor and RAG

RECALL uses Retrieval-Augmented Generation (RAG) to provide answers grounded in the user's learning materials.

The general workflow is:

1. Receive the user's question.
2. Generate or process the query representation.
3. Retrieve relevant learning content.
4. Pass relevant context to the configured AI model.
5. Generate a context-aware response.
6. Return the answer with relevant source information.
7. Persist the conversation history.

The system is designed to prioritize uploaded learning materials rather than relying only on general AI responses.

### 9.5 Quiz Generation

The quiz service supports:

- Generating questions from learning materials.
- Recording submitted answers.
- Evaluating quiz performance.
- Saving quiz results.
- Tracking topic-level performance.

### 9.6 Focused Revision

Focused Revision uses saved quiz performance to identify topics that require additional attention.

It supports:

- Identifying incorrectly answered questions.
- Finding weak learning topics.
- Providing explanations for incorrect answers.
- Generating targeted revision quizzes.
- Tracking improvement through subsequent attempts.

---

## 10. Database and Vector Search

PostgreSQL stores structured application data, including:

- User information.
- Learning materials.
- Extracted concepts.
- Knowledge relationships.
- Quiz questions and attempts.
- AI conversation history.
- Learning progress and preferences.

The pgvector extension supports vector storage and similarity-based retrieval for semantic search.

---

## 11. Error Handling and Security

The backend includes:

- JWT authentication middleware.
- Password hashing.
- Centralized error handling.
- Environment-based configuration.
- File upload validation.
- User-specific data access.
- Server-side AI API key management.

Sensitive configuration values must remain in environment variables and must never be committed to the repository.

---

## 12. Health Check

The backend provides a health endpoint:

```http
GET /api/health
```

Local URL:

```text
http://localhost:5000/api/health
```

A successful response confirms that the backend is running and reports database and pgvector connectivity.

Example response:

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "database": {
      "connected": true,
      "pgvector": true
    }
  },
  "message": "RECALL backend is running"
}
```

---

## 13. Current Limitations

Some functionality depends on external configuration and supported services.

- AI-powered features require valid provider credentials.
- OCR functionality depends on the configured OCR provider.
- Scanned PDFs may require OCR when selectable text is unavailable.
- Password reset email functionality requires email service configuration.
- Social login requires additional provider integration.
- Offline functionality requires additional client-side implementation.

---

## 14. Future Enhancements

Planned improvements include:

- Enhanced document and image understanding.
- More advanced semantic retrieval.
- Improved knowledge graph relationships.
- Personalized learning recommendations.
- Advanced learning analytics.
- More adaptive spaced-repetition strategies.
- Expanded AI-powered revision capabilities.

---

## 15. Project Information

**Project:** RECALL – Everything You Learn, Connected.

**Repository:** [gopika-it/RECALL](https://github.com/gopika-it/RECALL)

**Backend:** Node.js, Express.js, TypeScript

**Database:** PostgreSQL with pgvector

**AI Integration:** Groq / Gemini

**Purpose:** To create a connected and personalized learning environment that helps students understand, organize, test, and retain knowledge.