import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef,
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  CdkDragDrop,
  DragDropModule,
  moveItemInArray,
  transferArrayItem,
} from '@angular/cdk/drag-drop';
import { forkJoin } from 'rxjs';

interface Task {
  id: string;
  title: string;
  description: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'DONE';
  category: 'WORK' | 'PERSONAL';
  position: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, DragDropModule, RouterModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class DashboardComponent implements OnInit {
  private http = inject(HttpClient);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  tasks: Task[] = [];
  showForm = false;
  editingTask: Task | null = null;

  userRole: 'OWNER' | 'ADMIN' | 'VIEWER' = 'VIEWER';
  currentOrg = 'Main Veterans Association';

  filterCategory = '';
  searchQuery = '';
  isDarkMode = false;
  formError: string | null = null;

  kanbanColumns = [
    { status: 'OPEN', title: 'Open' },
    { status: 'IN_PROGRESS', title: 'In Progress' },
    { status: 'DONE', title: 'Done' },
  ];

  ngOnInit() {
    this.updateDarkModeState();
    this.decodeToken();
    this.loadTasks();
  }

  updateDarkModeState() {
    this.isDarkMode = document.documentElement.classList.contains('dark');
  }

  toggleDarkMode() {
    this.isDarkMode = !this.isDarkMode;
    localStorage.setItem('darkMode', this.isDarkMode.toString());
    if (this.isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  decodeToken() {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        this.userRole = payload.role;
        this.currentOrg = payload.organizationId || 'Main Association';
      } catch (e) {
        console.error('Failed to parse token', e);
        this.onLogout();
      }
    }
  }

  loadTasks() {
    const params: string[] = [];

    if (this.filterCategory) {
      params.push(`category=${this.filterCategory}`);
    }

    if (this.searchQuery) {
      params.push(`search=${encodeURIComponent(this.searchQuery)}`);
    }

    const query = params.length > 0 ? '?' + params.join('&') : '';

    this.http
      .get<Task[]>(`http://localhost:3000/api/tasks${query}`)
      .subscribe({
        next: (data) => {
          this.tasks = data;
          this.cdr.detectChanges();
        },
        error: (err) => console.error('API Error:', err),
      });
  }

  onCategoryChange(value: string) {
    this.filterCategory = value;
    this.loadTasks();
  }

  getTasksByStatus(status: string): Task[] {
    return this.tasks.filter((t) => t.status === status);
  }

  getConnectedLists(currentStatus: string): string[] {
    return this.kanbanColumns
      .map((c) => c.status)
      .filter((s) => s !== currentStatus);
  }

  onTaskDrop(event: CdkDragDrop<Task[]>) {
    if (this.userRole === 'VIEWER') return;

    if (event.previousContainer === event.container) {
      moveItemInArray(
        event.container.data,
        event.previousIndex,
        event.currentIndex,
      );
      const status = event.container.id as Task['status'];
      const requests = event.container.data.map((task, i) =>
        this.http.put(`http://localhost:3000/api/tasks/${task.id}`, {
          status,
          position: i,
        }),
      );
      forkJoin(requests).subscribe({
        next: () => this.loadTasks(),
        error: () => this.loadTasks(),
      });
    } else {
      const task = event.previousContainer.data[event.previousIndex];
      const newStatus = event.container.id as Task['status'];

      transferArrayItem(
        event.previousContainer.data,
        event.container.data,
        event.previousIndex,
        event.currentIndex,
      );

      this.http
        .put(`http://localhost:3000/api/tasks/${task.id}`, {
          status: newStatus,
          position: event.currentIndex,
        })
        .subscribe({
          next: () => this.loadTasks(),
          error: () => this.loadTasks(),
        });
    }
  }

  toggleForm() {
    this.showForm = !this.showForm;
    if (!this.showForm) {
      this.editingTask = null;
      this.formError = null;
    }
  }

  editTask(task: Task) {
    this.editingTask = { ...task };
    this.showForm = true;
  }

  cancelEdit() {
    this.showForm = false;
    this.editingTask = null;
    this.formError = null;
  }

  saveTask(title: string, description: string, category: string) {
    this.formError = null;
    if (!title.trim() || !description.trim()) {
      this.formError = 'Title and description are required.';
      this.cdr.detectChanges();
      return;
    }

    if (this.editingTask) {
      this.http
        .put(`http://localhost:3000/api/tasks/${this.editingTask.id}`, {
          title,
          description,
          category,
        })
        .subscribe({
          next: () => {
            this.loadTasks();
            this.cancelEdit();
          },
          error: (err) =>
            alert(
              'Error updating task: ' +
                (err.error?.message || err.message),
            ),
        });
    } else {
      this.http
        .post('http://localhost:3000/api/tasks', {
          title,
          description,
          category,
        })
        .subscribe({
          next: () => {
            this.loadTasks();
            this.cancelEdit();
          },
          error: (err) =>
            alert(
              'Error creating task: ' +
                (err.error?.message || err.message),
            ),
        });
    }
  }

  deleteTask(id: string) {
    if (!confirm('Are you sure you want to delete this task?')) return;

    this.http.delete(`http://localhost:3000/api/tasks/${id}`).subscribe({
      next: () => this.loadTasks(),
      error: (err) =>
        alert(
          'Error deleting task: ' + (err.error?.message || err.message),
        ),
    });
  }

  onLogout() {
    localStorage.removeItem('token');
    this.router.navigate(['/login']);
  }
}
