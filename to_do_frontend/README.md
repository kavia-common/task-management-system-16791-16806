# Ocean Tasks (Qwik) ⚡️

A bold, high-contrast task management frontend built with Qwik and QwikCity, themed with the "Ocean Professional" palette:
- Background: #000000, Surface: #1F2937
- Primary: #F97316, Secondary/Success: #10B981, Error: #EF4444
- Rounded corners, bold typography, striking contrasts

## Features
- Single-column responsive layout
- Navbar with quick filters
- Add/Edit task form with validation
- Task list with search, priority, due date, and completion toggle
- REST API integration with automatic mock fallback

## Development
```bash
npm install
npm start
```

Open http://localhost:3000

## API Integration
The app will call a backend if Vite env `VITE_API_BASE_URL` is set (see `.env.example`).
Expected endpoints:
- GET    {VITE_API_BASE_URL}/api/tasks
- POST   {VITE_API_BASE_URL}/api/tasks
- PUT    {VITE_API_BASE_URL}/api/tasks/:id
- DELETE {VITE_API_BASE_URL}/api/tasks/:id

If not set or unreachable, an in-memory mock data store is used.

## Project Structure
- src/routes/index.tsx: Main page with layout, form, and list
- src/services/tasks.ts: API client with mock fallback
- src/global.css: Theme and global styles
