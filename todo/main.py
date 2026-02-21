from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional
import sqlite3
import os

app = FastAPI(title="ToDo App")

DB_PATH = "todo.db"


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS todos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            completed BOOLEAN NOT NULL DEFAULT 0,
            priority TEXT NOT NULL DEFAULT 'medium',
            due_date TEXT,
            created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
        )
    """)
    conn.commit()
    conn.close()


init_db()


class TodoCreate(BaseModel):
    title: str
    priority: str = "medium"
    due_date: Optional[str] = None


class TodoUpdate(BaseModel):
    title: Optional[str] = None
    completed: Optional[bool] = None
    priority: Optional[str] = None
    due_date: Optional[str] = None


@app.get("/api/todos")
def get_todos(filter: str = "all"):
    conn = get_db()
    if filter == "active":
        rows = conn.execute("SELECT * FROM todos WHERE completed = 0 ORDER BY created_at DESC").fetchall()
    elif filter == "completed":
        rows = conn.execute("SELECT * FROM todos WHERE completed = 1 ORDER BY created_at DESC").fetchall()
    else:
        rows = conn.execute("SELECT * FROM todos ORDER BY created_at DESC").fetchall()
    conn.close()
    return [dict(row) for row in rows]


@app.post("/api/todos", status_code=201)
def create_todo(todo: TodoCreate):
    conn = get_db()
    cur = conn.execute(
        "INSERT INTO todos (title, priority, due_date) VALUES (?, ?, ?)",
        (todo.title.strip(), todo.priority, todo.due_date)
    )
    conn.commit()
    row = conn.execute("SELECT * FROM todos WHERE id = ?", (cur.lastrowid,)).fetchone()
    conn.close()
    return dict(row)


@app.patch("/api/todos/{todo_id}")
def update_todo(todo_id: int, todo: TodoUpdate):
    conn = get_db()
    existing = conn.execute("SELECT * FROM todos WHERE id = ?", (todo_id,)).fetchone()
    if not existing:
        conn.close()
        raise HTTPException(status_code=404, detail="Todo not found")

    fields = {}
    if todo.title is not None:
        fields["title"] = todo.title.strip()
    if todo.completed is not None:
        fields["completed"] = int(todo.completed)
    if todo.priority is not None:
        fields["priority"] = todo.priority
    if todo.due_date is not None:
        fields["due_date"] = todo.due_date

    if fields:
        set_clause = ", ".join(f"{k} = ?" for k in fields)
        conn.execute(
            f"UPDATE todos SET {set_clause} WHERE id = ?",
            (*fields.values(), todo_id)
        )
        conn.commit()

    row = conn.execute("SELECT * FROM todos WHERE id = ?", (todo_id,)).fetchone()
    conn.close()
    return dict(row)


@app.delete("/api/todos/{todo_id}", status_code=204)
def delete_todo(todo_id: int):
    conn = get_db()
    existing = conn.execute("SELECT * FROM todos WHERE id = ?", (todo_id,)).fetchone()
    if not existing:
        conn.close()
        raise HTTPException(status_code=404, detail="Todo not found")
    conn.execute("DELETE FROM todos WHERE id = ?", (todo_id,))
    conn.commit()
    conn.close()


@app.delete("/api/todos", status_code=204)
def clear_completed():
    conn = get_db()
    conn.execute("DELETE FROM todos WHERE completed = 1")
    conn.commit()
    conn.close()


app.mount("/static", StaticFiles(directory="static"), name="static")


@app.get("/")
def index():
    return FileResponse("static/index.html")
