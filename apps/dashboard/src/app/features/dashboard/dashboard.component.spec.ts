import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { DashboardComponent } from './dashboard';
import { Task } from '@ssaif/data';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent, HttpClientTestingModule],
      providers: [
        {
          provide: Router,
          useValue: { navigate: jest.fn(), parseUrl: jest.fn() },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    localStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('state', () => {
    it('should have initial tasks empty', () => {
      expect(component.tasks).toEqual([]);
    });

    it('should have filterCategory and searchQuery empty by default', () => {
      expect(component.filterCategory).toBe('');
      expect(component.searchQuery).toBe('');
    });

    it('should have showForm false, editingTask null, and formError null', () => {
      expect(component.showForm).toBe(false);
      expect(component.editingTask).toBeNull();
      expect(component.formError).toBeNull();
    });

    it('should have kanbanColumns with OPEN, IN_PROGRESS, DONE', () => {
      expect(component.kanbanColumns.map((c) => c.status)).toEqual([
        'OPEN',
        'IN_PROGRESS',
        'DONE',
      ]);
    });
  });

  describe('getTasksByStatus', () => {
    it('should filter tasks by status', () => {
      component.tasks = [
        { id: '1', title: 'A', description: '', status: 'OPEN', category: 'WORK', position: 0 },
        { id: '2', title: 'B', description: '', status: 'DONE', category: 'WORK', position: 0 },
      ];
      expect(component.getTasksByStatus('OPEN')).toHaveLength(1);
      expect(component.getTasksByStatus('OPEN')[0].title).toBe('A');
      expect(component.getTasksByStatus('DONE')).toHaveLength(1);
      expect(component.getTasksByStatus('IN_PROGRESS')).toHaveLength(0);
    });
  });

  describe('getConnectedLists', () => {
    it('should return other column statuses for a given column', () => {
      expect(component.getConnectedLists('OPEN').sort()).toEqual([
        'DONE',
        'IN_PROGRESS',
      ]);
      expect(component.getConnectedLists('IN_PROGRESS').sort()).toEqual([
        'DONE',
        'OPEN',
      ]);
    });
  });

  describe('onCategoryChange', () => {
    it('should set filterCategory and call loadTasks', () => {
      component.onCategoryChange('WORK');
      expect(component.filterCategory).toBe('WORK');
      const req = httpMock.expectOne('http://localhost:3000/api/tasks?category=WORK');
      req.flush([]);
    });
  });

  describe('toggleForm', () => {
    it('should toggle showForm', () => {
      expect(component.showForm).toBe(false);
      component.toggleForm();
      expect(component.showForm).toBe(true);
      component.toggleForm();
      expect(component.showForm).toBe(false);
    });

    it('should clear editingTask when closing form', () => {
      component.editingTask = { id: '1', title: 'T', description: 'D', status: 'OPEN', category: 'WORK', position: 0 };
      component.showForm = true;
      component.toggleForm();
      expect(component.editingTask).toBeNull();
    });
  });

  describe('editTask', () => {
    it('should set editingTask and open form', () => {
      const task = { id: '1', title: 'T', description: 'D', status: 'OPEN', category: 'WORK', position: 0 };
      component.editTask(task as Task);
      expect(component.editingTask).toEqual({ ...task });
      expect(component.showForm).toBe(true);
    });
  });

  describe('cancelEdit', () => {
    it('should close form and clear editingTask and formError', () => {
      component.showForm = true;
      component.editingTask = { id: '1', title: 'T', description: 'D', status: 'OPEN', category: 'WORK', position: 0 };
      component.formError = 'Title and description are required.';
      component.cancelEdit();
      expect(component.showForm).toBe(false);
      expect(component.editingTask).toBeNull();
      expect(component.formError).toBeNull();
    });
  });

  describe('loadTasks', () => {
    it('should fetch tasks and update state', () => {
      const mockTasks = [
        { id: '1', title: 'Task 1', description: 'D', status: 'OPEN', category: 'WORK', position: 0 },
      ];
      component.ngOnInit();
      const req = httpMock.expectOne('http://localhost:3000/api/tasks');
      expect(req.request.method).toBe('GET');
      req.flush(mockTasks);
      expect(component.tasks).toEqual(mockTasks);
    });

    it('should append category and search to URL when set', () => {
      component.filterCategory = 'WORK';
      component.searchQuery = 'test';
      component.loadTasks();
      const req = httpMock.expectOne(
        'http://localhost:3000/api/tasks?category=WORK&search=test',
      );
      req.flush([]);
    });
  });

  describe('saveTask', () => {
    it('should set formError and not send request when title or description empty', () => {
      component.saveTask('', 'desc', 'WORK');
      expect(component.formError).toBe('Title and description are required.');
      httpMock.expectNone('http://localhost:3000/api/tasks');

      component.formError = null;
      component.saveTask('title', '', 'WORK');
      expect(component.formError).toBe('Title and description are required.');
      httpMock.expectNone('http://localhost:3000/api/tasks');
    });

    it('should set formError when title or description is whitespace-only', () => {
      component.saveTask('   ', 'desc', 'WORK');
      expect(component.formError).toBe('Title and description are required.');

      component.formError = null;
      component.saveTask('title', '   ', 'WORK');
      expect(component.formError).toBe('Title and description are required.');
    });

    it('should POST when creating (no editingTask)', () => {
      component.saveTask('New', 'Desc', 'WORK');
      const req = httpMock.expectOne('http://localhost:3000/api/tasks');
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ title: 'New', description: 'Desc', category: 'WORK' });
      req.flush({ id: '1' });
      const getReq = httpMock.expectOne('http://localhost:3000/api/tasks');
      getReq.flush([]);
    });

    it('should PUT when editing', () => {
      component.editingTask = {
        id: 'task-1',
        title: 'Old',
        description: 'OldDesc',
        status: 'OPEN',
        category: 'WORK',
        position: 0,
      };
      component.saveTask('Updated', 'UpdatedDesc', 'PERSONAL');
      const req = httpMock.expectOne('http://localhost:3000/api/tasks/task-1');
      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual({
        title: 'Updated',
        description: 'UpdatedDesc',
        category: 'PERSONAL',
      });
      req.flush({});
      const getReq = httpMock.expectOne('http://localhost:3000/api/tasks');
      getReq.flush([]);
    });
  });

  describe('onLogout', () => {
    it('should remove token and navigate to login', () => {
      localStorage.setItem('token', 'x');
      component.onLogout();
      expect(localStorage.getItem('token')).toBeNull();
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
    });
  });
});
