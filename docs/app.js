const STORAGE_KEY = 'todos';
let currentFilter = 'all';
let editingId = null;

// --- Storage ---
function loadFromStorage() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
}

function saveToStorage(todos) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function nextId(todos) {
  return todos.length > 0 ? Math.max(...todos.map(t => t.id)) + 1 : 1;
}

// --- Filter ---
function filterTodos(todos) {
  if (currentFilter === 'active') return todos.filter(t => !t.completed);
  if (currentFilter === 'completed') return todos.filter(t => t.completed);
  return todos;
}

// --- Render ---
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

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function render() {
  const all = loadFromStorage();
  const todos = filterTodos(all);
  const list = document.getElementById('todo-list');
  const empty = document.getElementById('empty-state');
  const stats = document.getElementById('stats');

  const active = all.filter(t => !t.completed).length;
  stats.textContent = `${active} 件未完了 / ${all.length} 件`;

  list.innerHTML = '';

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

// --- Add ---
document.getElementById('todo-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = document.getElementById('todo-input');
  const title = input.value.trim();
  if (!title) return;

  const todos = loadFromStorage();
  todos.unshift({
    id: nextId(todos),
    title,
    completed: false,
    priority: document.getElementById('priority-select').value,
    due_date: document.getElementById('due-date-input').value || null,
    created_at: new Date().toISOString(),
  });
  saveToStorage(todos);

  input.value = '';
  document.getElementById('due-date-input').value = '';
  render();
});

// --- Toggle / Edit / Delete ---
document.getElementById('todo-list').addEventListener('click', (e) => {
  const target = e.target;
  const id = parseInt(target.dataset.id);
  if (!id) return;

  const todos = loadFromStorage();

  if (target.classList.contains('checkbox')) {
    const todo = todos.find(t => t.id === id);
    if (todo) todo.completed = !todo.completed;
    saveToStorage(todos);
    render();
  }

  if (target.classList.contains('delete')) {
    saveToStorage(todos.filter(t => t.id !== id));
    render();
  }

  if (target.classList.contains('edit')) {
    openEditModal(id);
  }
});

// --- Filter ---
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    render();
  });
});

// --- Clear completed ---
document.getElementById('clear-completed').addEventListener('click', () => {
  const todos = loadFromStorage().filter(t => !t.completed);
  saveToStorage(todos);
  render();
});

// --- Edit modal ---
function openEditModal(id) {
  const todo = loadFromStorage().find(t => t.id === id);
  if (!todo) return;

  editingId = id;
  document.getElementById('edit-input').value = todo.title;
  document.getElementById('edit-priority').value = todo.priority;
  document.getElementById('edit-due-date').value = todo.due_date ?? '';
  document.getElementById('edit-modal').classList.remove('hidden');
  document.getElementById('edit-input').focus();
}

document.getElementById('edit-save').addEventListener('click', () => {
  const title = document.getElementById('edit-input').value.trim();
  if (!title) return;

  const todos = loadFromStorage();
  const todo = todos.find(t => t.id === editingId);
  if (todo) {
    todo.title = title;
    todo.priority = document.getElementById('edit-priority').value;
    todo.due_date = document.getElementById('edit-due-date').value || null;
    saveToStorage(todos);
  }

  closeModal();
  render();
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
render();
