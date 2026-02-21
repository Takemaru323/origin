# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Start the server
uvicorn main:app --reload

# Install dependencies
pip install -r requirements.txt
```

App runs at http://localhost:8000

## Architecture

Single-page ToDo app with a FastAPI backend and vanilla JS frontend.

**Backend** (`main.py`):
- FastAPI app with SQLite (via built-in `sqlite3`)
- Database auto-initialized on startup (`todo.db`)
- REST API under `/api/todos`
- Serves frontend static files from `/static/`

**API endpoints**:
- `GET /api/todos?filter=all|active|completed` — list todos
- `POST /api/todos` — create todo `{title, priority, due_date}`
- `PATCH /api/todos/{id}` — update todo (partial)
- `DELETE /api/todos/{id}` — delete one
- `DELETE /api/todos` — clear all completed

**Frontend** (`static/`):
- `index.html` — single page with form, filter bar, list, edit modal
- `style.css` — dark theme using CSS custom properties
- `app.js` — all logic via `fetch` API, event delegation on the list

**Data model** (SQLite):
```sql
id INTEGER PRIMARY KEY AUTOINCREMENT
title TEXT NOT NULL
completed BOOLEAN DEFAULT 0
priority TEXT DEFAULT 'medium'  -- 'low' | 'medium' | 'high'
due_date TEXT                   -- ISO date string or NULL
created_at TEXT                 -- datetime('now', 'localtime')
```
