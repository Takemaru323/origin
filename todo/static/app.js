const API = '/api/todos';
let currentFilter = 'all';
let editingId = null;

// --- API helpers ---
async function apiFetch(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) throw new Error(await res.text());
  if (res.status === 204) return null;
  return res.json();
}

// --- Render ---
function priorityLabel(p) {
  return { high: '高', medium: '中', low: '低' }[p] ?? p;
}

function formatDate(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' });
}

function isOverdue(dateStr) {
  if (!dateStr) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(dateStr + 'T00:00:00') < today;
}

function renderTodos(todos) {
  const list = document.getElementById('todo-list');
  const empty = document.getElementById('empty-state');
  const stats = document.getElementById('stats');

  list.innerHTML = '';

  const active = todos.filter(t => !t.completed).length;
  const total = todos.length;
  stats.textContent = `${active} 件未完了 / ${total} 件`;

  if (todos.length === 0) {
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');

  for (const todo of todos) {
    const li = document.createElement('li');
    li.className = `todo-item ${todo.completed ? 'completed' : ''}`;
    li.dataset.id = todo.id;

    const dueMeta = todo.due_date
      ? `<span class="due-date ${isOverdue(todo.due_date) && !todo.completed ? 'overdue' : ''}">
           ${isOverdue(todo.due_date) && !todo.completed ? '⚠ ' : ''}期限: ${formatDate(todo.due_date)}
         </span>`
      : '';

    li.innerHTML = `
      <div class="checkbox ${todo.completed ? 'checked' : ''}" data-id="${todo.id}"></div>
      <div class="priority-dot ${todo.priority}"></div>
      <div class="todo-content">
        <div class="todo-title">${escapeHtml(todo.title)}</div>
        ${dueMeta ? `<div class="todo-meta">${dueMeta}</div>` : ''}
      </div>
      <div class="todo-actions">
        <button class="action-btn edit" data-id="${todo.id}">編集</button>
        <button class="action-btn delete" data-id="${todo.id}">削除</button>
      </div>
    `;
    list.appendChild(li);
  }
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// --- Load ---
async function loadTodos() {
  const todos = await apiFetch(`${API}?filter=${currentFilter}`);
  renderTodos(todos);
}

// --- Add ---
document.getElementById('todo-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = document.getElementById('todo-input');
  const title = input.value.trim();
  if (!title) return;

  const priority = document.getElementById('priority-select').value;
  const dueDate = document.getElementById('due-date-input').value || null;

  await apiFetch(API, {
    method: 'POST',
    body: JSON.stringify({ title, priority, due_date: dueDate }),
  });

  input.value = '';
  document.getElementById('due-date-input').value = '';
  await loadTodos();
});

// --- Toggle / Edit / Delete (event delegation) ---
document.getElementById('todo-list').addEventListener('click', async (e) => {
  const target = e.target;
  const id = target.dataset.id;
  if (!id) return;

  if (target.classList.contains('checkbox')) {
    const completed = !target.classList.contains('checked');
    await apiFetch(`${API}/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ completed }),
    });
    await loadTodos();
  }

  if (target.classList.contains('delete')) {
    await apiFetch(`${API}/${id}`, { method: 'DELETE' });
    await loadTodos();
  }

  if (target.classList.contains('edit')) {
    openEditModal(parseInt(id));
  }
});

// --- Filter ---
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    loadTodos();
  });
});

// --- Clear completed ---
document.getElementById('clear-completed').addEventListener('click', async () => {
  await apiFetch(API, { method: 'DELETE' });
  await loadTodos();
});

// --- Edit modal ---
async function openEditModal(id) {
  const todos = await apiFetch(API);
  const todo = todos.find(t => t.id === id);
  if (!todo) return;

  editingId = id;
  document.getElementById('edit-input').value = todo.title;
  document.getElementById('edit-priority').value = todo.priority;
  document.getElementById('edit-due-date').value = todo.due_date ?? '';
  document.getElementById('edit-modal').classList.remove('hidden');
  document.getElementById('edit-input').focus();
}

document.getElementById('edit-save').addEventListener('click', async () => {
  const title = document.getElementById('edit-input').value.trim();
  if (!title) return;

  const priority = document.getElementById('edit-priority').value;
  const dueDate = document.getElementById('edit-due-date').value || null;

  await apiFetch(`${API}/${editingId}`, {
    method: 'PATCH',
    body: JSON.stringify({ title, priority, due_date: dueDate }),
  });

  closeModal();
  await loadTodos();
});

document.getElementById('edit-cancel').addEventListener('click', closeModal);

document.getElementById('edit-modal').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) closeModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

function closeModal() {
  document.getElementById('edit-modal').classList.add('hidden');
  editingId = null;
}

// --- Init ---
loadTodos();
