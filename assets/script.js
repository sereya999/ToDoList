
class TodoList {
    constructor() {
        // Éléments DOM
        this.taskInput = document.getElementById('taskInput');
        this.addTaskBtn = document.getElementById('addTaskBtn');
        this.taskList = document.getElementById('taskList');
        this.taskCount = document.getElementById('taskCount');
        this.clearCompletedBtn = document.getElementById('clearCompleted');
        
        // État
        this.tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        this.currentFilter = 'all';
        
        // Initialisation
        this.initEventListeners();
        this.renderTasks();
        this.updateStats();
    }
    
    initEventListeners() {
        // Ajout de tâche
        this.addTaskBtn.addEventListener('click', () => this.addTask());
        this.taskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTask();
        });
        
        // Filtres
        document.getElementById('showAll').addEventListener('click', () => this.setFilter('all'));
        document.getElementById('showActive').addEventListener('click', () => this.setFilter('active'));
        document.getElementById('showCompleted').addEventListener('click', () => this.setFilter('completed'));
        
        // Nettoyage
        this.clearCompletedBtn.addEventListener('click', () => this.clearCompleted());
        
        // Drag and Drop
        this.setupDragAndDrop();
    }
    
    addTask() {
        const text = this.taskInput.value.trim();
        if (!text) return;
        
        this.tasks.push({
            id: Date.now(),
            text,
            completed: false,
            createdAt: new Date().toISOString()
        });
        
        this.taskInput.value = '';
        this.saveAndRender();
    }
    
    editTask(id, newText) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.text = newText.trim();
            this.saveAndRender();
        }
    }
    
    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.saveAndRender();
        }
    }
    
    deleteTask(id) {
        this.tasks = this.tasks.filter(t => t.id !== id);
        this.saveAndRender();
    }
    
    clearCompleted() {
        this.tasks = this.tasks.filter(t => !t.completed);
        this.saveAndRender();
    }
    
    setFilter(filter) {
        this.currentFilter = filter;
        document.querySelectorAll('.filters button').forEach(btn => {
            btn.classList.toggle('active', btn.id === `show${filter.charAt(0).toUpperCase() + filter.slice(1)}`);
        });
        this.renderTasks();
    }
    
    setupDragAndDrop() {
        let draggedItem = null;
        
        this.taskList.addEventListener('dragstart', (e) => {
            if (e.target.classList.contains('task')) {
                draggedItem = e.target;
                e.target.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/html', e.target.innerHTML);
            }
        });
        
        this.taskList.addEventListener('dragover', (e) => {
            e.preventDefault();
            const afterElement = this.getDragAfterElement(e.clientY);
            const currentItem = document.querySelector('.dragging');
            
            if (!currentItem || !afterElement) {
                return;
            }
            
            if (afterElement === currentItem.nextSibling) {
                this.taskList.insertBefore(currentItem, afterElement.nextSibling);
            } else {
                this.taskList.insertBefore(currentItem, afterElement);
            }
        });
        
        this.taskList.addEventListener('dragend', (e) => {
            if (e.target.classList.contains('task')) {
                e.target.classList.remove('dragging');
                this.updateTaskOrder();
            }
        });
    }
    
    getDragAfterElement(y) {
        const draggableElements = [...this.taskList.querySelectorAll('.task:not(.dragging)')];
        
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
    
    updateTaskOrder() {
        const newOrder = [];
        const taskElements = this.taskList.querySelectorAll('.task');
        
        taskElements.forEach(element => {
            const taskId = parseInt(element.dataset.id);
            const task = this.tasks.find(t => t.id === taskId);
            if (task) newOrder.push(task);
        });
        
        this.tasks = newOrder;
        this.saveTasks();
    }
    
    getFilteredTasks() {
        switch (this.currentFilter) {
            case 'active': return this.tasks.filter(t => !t.completed);
            case 'completed': return this.tasks.filter(t => t.completed);
            default: return [...this.tasks];
        }
    }
    
    renderTasks() {
        this.taskList.innerHTML = '';
        const tasksToRender = this.getFilteredTasks();
        
        tasksToRender.forEach(task => {
            const taskElement = document.createElement('li');
            taskElement.className = `task ${task.completed ? 'completed' : ''}`;
            taskElement.draggable = true;
            taskElement.dataset.id = task.id;
            
            // Checkbox
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.checked = task.completed;
            checkbox.addEventListener('change', () => this.toggleTask(task.id));
            
            // Texte de la tâche
            const taskText = document.createElement('span');
            taskText.className = 'task-text';
            taskText.textContent = task.text;
            
            // Champ d'édition
            const editInput = document.createElement('input');
            editInput.type = 'text';
            editInput.className = 'edit-input';
            editInput.value = task.text;
            editInput.style.display = 'none';
            
            // Boutons
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'delete-btn';
            deleteBtn.innerHTML = '&times;';
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.deleteTask(task.id);
            });
            
            // Événements d'édition
            taskText.addEventListener('dblclick', () => {
                taskText.style.display = 'none';
                editInput.style.display = 'block';
                editInput.focus();
            });
            
            editInput.addEventListener('blur', () => {
                this.finishEditing(task.id, editInput, taskText);
            });
            
            editInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.finishEditing(task.id, editInput, taskText);
                }
            });
            
            // Assemblage
            taskElement.append(checkbox, taskText, editInput, deleteBtn);
            this.taskList.appendChild(taskElement);
        });
    }
    
    finishEditing(id, editInput, taskText) {
        this.editTask(id, editInput.value);
        editInput.style.display = 'none';
        taskText.style.display = 'inline';
    }
    
    updateStats() {
        const activeTasks = this.tasks.filter(t => !t.completed).length;
        this.taskCount.textContent = `${activeTasks} tâche(s) restante(s)`;
    }
    
    saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(this.tasks));
    }
    
    saveAndRender() {
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
    }
}

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
    new TodoList();
});

