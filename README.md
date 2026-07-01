# Agile Board - Separate Backend & Frontend

A high-fidelity project management application built with a **separate Backend and Frontend** architecture to submit for assessment.

## Project Architecture

```
/Users/ashish/Web Application/
├── backend/                  # REST API Server (Node/Express/Prisma/SQLite)
│   ├── prisma/               # Database schemas & dev.db
│   ├── src/                  # Express controllers & Prisma Client
│   └── scripts/              # Integration verify-api test suite
├── frontend/                 # Client UI (Next.js/React)
│   └── src/                  # Glassmorphic views & custom modules
├── README.md                 # Setup & running instructions (This file)
├── API_DOCUMENTATION.md      # REST API schemas and payloads
└── postman_collection.json   # Downloadable Postman API test collection
```

---

## 🚀 Setup & Running Instructions

### 1. Start the Backend API (Port 5001)
Open a terminal in the `backend/` directory:
```bash
cd backend
npm install
npx prisma db push
npx prisma generate
npm run seed
npm run dev
```
The Express server will start on **[http://localhost:5001](http://localhost:5001)**.

#### Run Backend Integration Tests
Verify database relationship constraints, unassigned defaults, same-board moving rules, and cascading deletes:
```bash
npm run test
```

---

### 2. Start the Frontend Client (Port 3000)
Open a second terminal in the `frontend/` directory:
```bash
cd frontend
npm install
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser. The client communicates with the backend on port 5000.

---

## 📋 REST APIs & Postman Testing

- Import the root-level `postman_collection.json` file in Postman to test all endpoints.
- Read `API_DOCUMENTATION.md` for schemas, body payloads, responses, and validation constraints.
