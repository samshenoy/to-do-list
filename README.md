# Daylist — Simple Full-Stack To-Do App

A small full-stack to-do list. The frontend is plain HTML, CSS and JavaScript; the backend is Node.js using only built-in modules. Tasks are stored in `data/tasks.json`.

## Requirements
- Node.js 18 or newer

## Run locally
1. Extract the project folder.
2. Open a terminal in the `todo-app` folder (the folder containing `server.js`).
3. Run:

   ```bash
   npm start
   ```

4. Open http://localhost:3000

No `npm install` is required because the backend uses only Node.js built-in modules.

## API
- `GET /api/tasks` — list tasks
- `POST /api/tasks` — create a task; JSON body: `{ "title": "Read a chapter" }`
- `PATCH /api/tasks/:id` — update `title` and/or `completed`
- `DELETE /api/tasks/:id` — delete a task

## Project structure
- `server.js` — HTTP server, REST API and static file hosting
- `public/index.html` — frontend structure
- `public/style.css` — styling and responsive layout
- `public/app.js` — frontend behaviour and API calls
- `data/tasks.json` — persistent task data (created automatically)
