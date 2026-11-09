# RECALL – Everything You Learn, Connected.

<p align="center">
  <strong>An AI-powered learning platform that transforms scattered study materials into connected knowledge.</strong>
</p>

<p align="center">
  Learn Smarter • Understand Better • Remember Longer
</p>

---

## About RECALL

Students often learn from multiple sources, including PDFs, handwritten notes, screenshots, videos, and online resources. However, keeping these materials organized, understanding connections between concepts, and remembering what they learn can be challenging.

**RECALL** is an AI-powered personalized learning platform designed to solve this problem.

It brings learning materials together in one place and uses artificial intelligence to transform them into structured knowledge, interactive learning experiences, and personalized revision activities.

Instead of simply storing study materials, RECALL helps students understand, connect, test, and retain what they learn.

---

## Key Features

### 1. Capture – Centralized Learning Materials
- Upload PDFs, notes, images, and supported learning materials.
- Keep study resources organized in one place.
- Extract and process content from uploaded materials.
- Track material processing status.

### 2. Understand – AI-Powered Learning
- Generate AI-powered notes and summaries.
- Extract important concepts from learning materials.
- Create knowledge cards for better understanding.
- Ask questions through the AI Tutor.

### 3. Connect – Knowledge Graph
- Identify relationships between concepts.
- Visualize connections between different topics.
- Explore related concepts through an interactive knowledge graph.
- Build a connected understanding of learning materials.

### 4. Test – Smart Quiz
- Generate quizzes from uploaded learning materials.
- Evaluate answers and track quiz performance.
- Review explanations for incorrect answers.
- Identify topics that need improvement.

### 5. Remember – Focused Revision
- Identify weak topics using quiz performance.
- Generate targeted revision questions.
- Review mistakes and understand incorrect answers.
- Track improvement across revision attempts.

### 6. Track – Learning Progress
- Monitor learning progress and mastery.
- View learning activity and quiz performance.
- Track recently processed materials.
- Manage learning preferences.

---

## How RECALL Works

RECALL follows a connected learning workflow:

```text
       CAPTURE
          |
          v
       UNDERSTAND
          |
          v
        CONNECT
          |
          v
          TEST
          |
          v
        REMEMBER
          |
          v
     FOCUSED REVISION
          |
          v
     IMPROVED LEARNING
```

Each stage builds on the previous one, helping students move beyond collecting information towards understanding and retaining knowledge.

---

## Technology Stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- Lucide React
- Motion
- Capacitor

### Backend
- Node.js
- Express.js
- TypeScript
- REST APIs

### Database
- PostgreSQL
- pgvector

### Artificial Intelligence
- Groq
- Gemini
- Retrieval-Augmented Generation (RAG)
- Vector embeddings
- Semantic search

### Authentication and Security
- JSON Web Tokens (JWT)
- bcrypt
- Environment-based configuration

---

## System Architecture

RECALL follows a frontend–backend architecture.

```text
+--------------------------------+
|          USER INTERFACE        |
|        React + TypeScript      |
+--------------------------------+
                |
                v
+--------------------------------+
|           BACKEND              |
|       Node.js + Express        |
|                                |
| Authentication                 |
| Material Processing            |
| AI Tutor                       |
| Quiz Generation                |
| Knowledge Management           |
| Progress Tracking              |
+--------------------------------+
                |
        +-------+-------+
        |               |
        v               v
+---------------+  +----------------+
|  PostgreSQL   |  |   AI SERVICES  |
|               |  |                |
| User Data     |  | Groq           |
| Materials     |  | Gemini         |
| Concepts      |  | Embeddings     |
| Quiz Results  |  |                |
| Progress      |  |                |
+---------------+  +----------------+
```

---

## Project Structure

```text
RECALL/
│
├── backend/
│   ├── src/
│   ├── migrations/
│   ├── uploads/
│   ├── package.json
│   └── README.md
│
├── src/
│   ├── components/
│   ├── screens/
│   ├── services/
│   ├── context/
│   ├── data/
│   └── types/
│
├── public/
│
├── .env.example
├── package.json
├── index.html
└── README.md
```

*The structure above highlights the main project directories. Refer to the actual source tree for the complete structure.*

---

## Getting Started

Follow these steps to run RECALL locally.

### Prerequisites

Make sure the following are installed:

- Node.js 20 or later
- npm
- PostgreSQL 17
- pgvector extension
- Git

You will also need valid credentials for the configured AI provider to use AI-powered features.

### 1. Clone the Repository

```bash
git clone https://github.com/gopika-it/RECALL.git
```

Navigate to the project directory:

```bash
cd RECALL
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Copy the example environment file in the project root.

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

**macOS/Linux:**

```bash
cp .env.example .env
```

Open `.env` and configure the required database credentials, JWT secret, AI provider settings, and other variables.

Replace all placeholder values with your actual configuration.

**Security:** Never commit `.env` or share API keys, database passwords, or JWT secrets.

### 4. Configure PostgreSQL

Create the database:

```sql
CREATE DATABASE recall;
```

Connect to the database:

```sql
\c recall
```

Enable pgvector:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

Update the database connection details in the root `.env` file.

### 5. Install Backend Dependencies

```bash
cd backend
npm install
```

### 6. Run Database Migrations

From the backend directory:

```bash
npm run migrate
```

### 7. Start the Backend

```bash
npm run dev
```

The backend runs at:

```text
http://localhost:5000
```

### 8. Start the Frontend

Open another terminal and navigate to the project root:

```bash
cd RECALL
npm run dev
```

The frontend normally runs at:

```text
http://localhost:3000
```

If Vite selects another available port, use the URL displayed in the terminal.

---

## Backend Documentation

For detailed backend setup, environment configuration, database information, API modules, and implementation details, refer to:

**[Backend README](backend/README.md)**

---

## Security

RECALL follows basic application security practices:

- Password hashing using bcrypt.
- JWT-based authentication.
- Protected API endpoints.
- User-specific data access.
- Server-side AI provider credentials.
- Environment-based configuration.

Never commit sensitive environment files or credentials to version control.

---

## Project Goals

The main objectives of RECALL are to:

- Provide a centralized platform for learning materials.
- Reduce the effort required to organize study resources.
- Improve understanding through AI-powered explanations.
- Help students identify relationships between concepts.
- Encourage active learning through quizzes.
- Improve long-term retention through focused revision.
- Provide personalized insights into learning progress.

---

## Future Enhancements

Potential improvements include:

- More advanced document and image understanding.
- Enhanced semantic retrieval and RAG.
- Improved knowledge graph generation.
- Personalized learning recommendations.
- Adaptive spaced-repetition strategies.
- Expanded learning analytics.
- Enhanced mobile and offline capabilities.

---

## Contributors

Developed as an academic project by students of Information Technology.

---

## Repository

**GitHub:** [gopika-it/RECALL](https://github.com/gopika-it/RECALL)

**Project Name:** RECALL

**Tagline:** Everything You Learn, Connected.

---

<p align="center">
  <strong>Learn it. Connect it. Recall it.</strong>
</p>