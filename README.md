# TaskFlow — MERN Stack Todo & Team Project Management System

A production-style full-stack Todo & Team Project Management application built with MongoDB, Express.js, React.js (Vite), and Node.js.

## Architecture Overview
- **Frontend:** React 18, Vite, Tailwind CSS, Axios (`withCredentials: true`)
- **Backend:** Node.js, Express.js (ES Modules), Mongoose, Helmet, CORS, Cookie Parser
- **Database:** MongoDB (Local or Atlas)

## Prerequisites
- Node.js >= 18.x
- npm >= 9.x
- MongoDB (Local service or MongoDB Atlas URI)

## Quick Start (Module 1)
1. Copy `backend/.env.example` to `backend/.env` and configure `MONGO_URI`.
2. Copy `frontend/.env.example` to `frontend/.env`.
3. Install dependencies:
   - `cd backend && npm install`
   - `cd frontend && npm install`
4. Run both servers in separate terminals:
   - Backend: `cd backend && npm run dev`
   - Frontend: `cd frontend && npm run dev`