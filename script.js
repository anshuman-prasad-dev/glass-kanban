/**
 * Glass Kanban - JavaScript Logic
 * Handles State, LocalStorage, Drag & Drop, and UI updates.
 */

class KanbanApp {
  constructor() {
    this.tasks = JSON.parse(localStorage.getItem('glass-kanban-tasks')) || [
      { id: '1', title: 'Research competitors', desc: 'Look at Trello and Asana UI', status: 'todo' },
      { id: '2', title: 'Design Glassmorphism UI', desc: 'Use CSS backdrop-filter', status: 'progress' },
      { id: '3', title: 'Setup project skeleton', desc: 'HTML, CSS variables', status: 'done' }
    ];
    
    this.draggedTask = null;
    this.currentListStatus = null; // Status column where task is being added
    
    this.init();
  }

  // ===== INITIALIZATION =====
  init() {
    this.cacheDOM();
    this.bindEvents();
    this.renderAll();
  }

  cacheDOM() {
    this.lists = {
      todo: document.getElementById('todo-list'),
      progress: document.getElementById('progress-list'),
      done: document.getElementById('done-list')
    };
    
    this.counts = {
      todo: document.getElementById('todo-count'),
      progress: document.getElementById('progress-count'),
      done: document.getElementById('done-count')
    };

    this.modal = document.getElementById('task-modal');
    this.taskInput = document.getElementById('task-input');
    this.taskDesc = document.getElementById('task-desc');
  }

  bindEvents() {
    // Setup Drag and Drop zones
    Object.values(this.lists).forEach(list => {
      list.addEventListener('dragover', this.handleDragOver.bind(this));
      list.addEventListener('dragleave', this.handleDragLeave.bind(this));
      list.addEventListener('drop', this.handleDrop.bind(this));
    });

    // Close modal on escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.modal.classList.contains('active')) {
        this.closeModal();
      }
    });
  }

  // ===== STATE MANAGEMENT =====
  save() {
    localStorage.setItem('glass-kanban-tasks', JSON.stringify(this.tasks));
    this.renderCounts();
  }

  addTask(title, desc, status) {
    const newTask = {
      id: Date.now().toString(),
      title,
      desc,
      status
    };
    this.tasks.push(newTask);
    this.save();
    this.renderAll();
  }

  deleteTask(id) {
    this.tasks = this.tasks.filter(t => t.id !== id);
    this.save();
    this.renderAll();
  }

  updateTaskStatus(taskId, newStatus) {
    const task = this.tasks.find(t => t.id === taskId);
    if (task && task.status !== newStatus) {
      task.status = newStatus;
      this.save();
      this.renderAll();
    }
  }

  // ===== RENDER LOGIC =====
  renderAll() {
    // Clear lists
    Object.values(this.lists).forEach(list => list.innerHTML = '');

    // Render tasks
    this.tasks.forEach(task => {
      const el = this.createTaskElement(task);
      if (this.lists[task.status]) {
        this.lists[task.status].appendChild(el);
      }
    });

    this.renderCounts();
  }

  renderCounts() {
    const counts = { todo: 0, progress: 0, done: 0 };
    this.tasks.forEach(task => {
      if (counts[task.status] !== undefined) counts[task.status]++;
    });

    this.counts.todo.textContent = counts.todo;
    this.counts.progress.textContent = counts.progress;
    this.counts.done.textContent = counts.done;
  }

  createTaskElement(task) {
    const card = document.createElement('div');
    card.className = 'task-card';
    card.draggable = true;
    card.dataset.id = task.id;

    const titleDiv = document.createElement('div');
    titleDiv.className = 'task-title';
    titleDiv.textContent = task.title;

    const descDiv = document.createElement('div');
    descDiv.className = 'task-desc';
    descDiv.textContent = task.desc;

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <path d="M2 3H12M4.5 3V2C4.5 1.44772 4.94772 1 5.5 1H8.5C9.05228 1 9.5 1.44772 9.5 2V3M5 6V11M9 6V11M3 3V12C3 12.5523 3.44772 13 4 13H10C10.5523 13 11 12.5523 11 12V3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;
    deleteBtn.title = "Delete Task";
    deleteBtn.onclick = (e) => {
      e.stopPropagation();
      this.deleteTask(task.id);
    };

    card.appendChild(titleDiv);
    if (task.desc) card.appendChild(descDiv);
    card.appendChild(deleteBtn);

    // Drag events
    card.addEventListener('dragstart', (e) => {
      this.draggedTask = card;
      setTimeout(() => card.classList.add('dragging'), 0);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', task.id);
    });

    card.addEventListener('dragend', () => {
      this.draggedTask.classList.remove('dragging');
      this.draggedTask = null;
      
      // Clean up drag over states
      Object.values(this.lists).forEach(list => list.classList.remove('drag-over'));
    });

    return card;
  }

  // ===== DRAG AND DROP HANDLERS =====
  handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    
    const list = e.currentTarget;
    list.classList.add('drag-over');

    // Visual sorting
    const afterElement = this.getDragAfterElement(list, e.clientY);
    if (this.draggedTask) {
      if (afterElement == null) {
        list.appendChild(this.draggedTask);
      } else {
        list.insertBefore(this.draggedTask, afterElement);
      }
    }
  }

  handleDragLeave(e) {
    e.currentTarget.classList.remove('drag-over');
  }

  handleDrop(e) {
    e.preventDefault();
    const list = e.currentTarget;
    list.classList.remove('drag-over');
    
    const taskId = e.dataTransfer.getData('text/plain');
    const newStatus = list.dataset.status;
    
    if (taskId && newStatus) {
      this.updateTaskStatus(taskId, newStatus);
    }
  }

  // Helper to determine dropping position
  getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.task-card:not(.dragging)')];

    return draggableElements.reduce((closest, child) => {
      const box = child.getBoundingClientRect();
      const offset = y - box.top - box.height / 2;
      
      if (offset < 0 && offset > closest.offset) {
        return { offset: offset, element: child };
      } else {
        return closest;
      }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
  }

  // ===== MODAL LOGIC =====
  openModal(statusTarget) {
    this.currentListStatus = statusTarget;
    this.taskInput.value = '';
    this.taskDesc.value = '';
    this.modal.classList.add('active');
    setTimeout(() => this.taskInput.focus(), 100);
  }

  closeModal() {
    this.modal.classList.remove('active');
    this.currentListStatus = null;
  }

  saveTask() {
    const title = this.taskInput.value.trim();
    const desc = this.taskDesc.value.trim();
    
    if (!title) {
      this.taskInput.style.borderColor = '#ff4757';
      setTimeout(() => this.taskInput.style.borderColor = '', 1000);
      return;
    }

    if (this.currentListStatus) {
      this.addTask(title, desc, this.currentListStatus);
      this.closeModal();
    }
  }
}

// Initialize on load
const app = new KanbanApp();
