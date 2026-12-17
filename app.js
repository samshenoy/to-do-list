const taskForm = document.querySelector('#taskForm');
const taskInput = document.querySelector('#taskInput');
const taskList = document.querySelector('#taskList');
const emptyState = document.querySelector('#emptyState');
const taskCount = document.querySelector('#taskCount');
const progressText = document.querySelector('#progressText');
const remainingText = document.querySelector('#remainingText');
const clearCompleted = document.querySelector('#clearCompleted');
const statusMessage = document.querySelector('#statusMessage');
const todayLabel = document.querySelector('#todayLabel');

let tasks = [];
let currentFilter = 'all';
let messageTimer;

todayLabel.textContent = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date());

function showMessage(message, isError = true) {
  statusMessage.textContent = message;
  statusMessage.style.color = isError ? '#d35454' : '#39865d';
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => { statusMessage.textContent = ''; }, 3500);
}

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  const data = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(data?.error || 'Something went wrong.');
  return data;
}

function render() {
  const completed = tasks.filter(task => task.completed).length;
  const remaining = tasks.length - completed;
  const visible = tasks.filter(task => currentFilter === 'all' || (currentFilter === 'active' && !task.completed) || (currentFilter === 'completed' && task.completed));

  taskCount.textContent = tasks.length;
  remainingText.textContent = `${remaining} ${remaining === 1 ? 'task' : 'tasks'} left`;
  progressText.textContent = tasks.length === 0 ? 'A fresh start. Add your first task.' : `${completed} of ${tasks.length} completed`;
  clearCompleted.disabled = completed === 0;
  taskList.replaceChildren();
  emptyState.hidden = visible.length !== 0;

  visible.forEach(task => {
    const item = document.createElement('li');
    item.className = `task-item${task.completed ? ' completed' : ''}`;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-check';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', task.completed ? 'Mark task as pending' : 'Mark task as completed');
    checkbox.addEventListener('change', () => updateTask(task.id, { completed: checkbox.checked }));

    const title = document.createElement('span');
    title.className = 'task-title';
    title.textContent = task.title;

    const actions = document.createElement('div');
    actions.className = 'task-actions';
    const edit = document.createElement('button');
    edit.className = 'icon-button';
    edit.type = 'button';
    edit.title = 'Edit task';
    edit.setAttribute('aria-label', `Edit ${task.title}`);
    edit.textContent = '✎';
    edit.addEventListener('click', () => editTask(task));
    const remove = document.createElement('button');
    remove.className = 'icon-button';
    remove.type = 'button';
    remove.title = 'Delete task';
    remove.setAttribute('aria-label', `Delete ${task.title}`);
    remove.textContent = '×';
    remove.addEventListener('click', () => deleteTask(task.id));
    actions.append(edit, remove);
    item.append(checkbox, title, actions);
    taskList.append(item);
  });
}

async function loadTasks() {
  try {
    tasks = await api('/api/tasks');
    render();
  } catch (error) {
    showMessage(`Could not connect to the backend: ${error.message}`);
    emptyState.hidden = false;
  }
}

async function updateTask(id, changes) {
  try {
    const updated = await api(`/api/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(changes) });
    tasks = tasks.map(task => task.id === id ? updated : task);
    render();
  } catch (error) { showMessage(error.message); render(); }
}

async function editTask(task) {
  const title = prompt('Edit your task:', task.title);
  if (title === null) return;
  if (!title.trim()) return showMessage('Task title cannot be empty.');
  await updateTask(task.id, { title: title.trim() });
}

async function deleteTask(id) {
  try {
    await api(`/api/tasks/${id}`, { method: 'DELETE' });
    tasks = tasks.filter(task => task.id !== id);
    render();
    showMessage('Task deleted.', false);
  } catch (error) { showMessage(error.message); }
}

taskForm.addEventListener('submit', async event => {
  event.preventDefault();
  const title = taskInput.value.trim();
  if (!title) return;
  const button = taskForm.querySelector('button');
  button.disabled = true;
  try {
    const task = await api('/api/tasks', { method: 'POST', body: JSON.stringify({ title }) });
    tasks.unshift(task);
    taskInput.value = '';
    currentFilter = 'all';
    document.querySelectorAll('.filter').forEach(filter => filter.classList.toggle('active', filter.dataset.filter === 'all'));
    render();
    taskInput.focus();
  } catch (error) { showMessage(error.message); }
  finally { button.disabled = false; }
});

document.querySelectorAll('.filter').forEach(button => {
  button.addEventListener('click', () => {
    currentFilter = button.dataset.filter;
    document.querySelectorAll('.filter').forEach(filter => filter.classList.toggle('active', filter === button));
    render();
  });
});

clearCompleted.addEventListener('click', async () => {
  const completedTasks = tasks.filter(task => task.completed);
  try {
    await Promise.all(completedTasks.map(task => api(`/api/tasks/${task.id}`, { method: 'DELETE' })));
    tasks = tasks.filter(task => !task.completed);
    render();
    showMessage('Completed tasks cleared.', false);
  } catch (error) {
    showMessage(`Some tasks could not be cleared: ${error.message}`);
    await loadTasks();
  }
});

loadTasks();
