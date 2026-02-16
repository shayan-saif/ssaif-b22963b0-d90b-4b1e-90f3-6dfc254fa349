import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { LoginComponent } from './login';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent, HttpClientTestingModule],
      providers: [
        { provide: Router, useValue: { navigate: jest.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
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

  it('should have errorMessage empty and isLoading false initially', () => {
    expect(component.errorMessage).toBe('');
    expect(component.isLoading).toBe(false);
  });

  describe('onLogin', () => {
    it('should clear error and set isLoading on submit', () => {
      component.errorMessage = 'Previous error';
      component.onLogin();
      expect(component.errorMessage).toBe('');
      expect(component.isLoading).toBe(true);
      const req = httpMock.expectOne('http://localhost:3000/api/auth/login');
      req.flush({ access_token: 'token' });
      expect(component.isLoading).toBe(false);
    });

    it('should store token and navigate to dashboard on success', () => {
      component.onLogin();
      const req = httpMock.expectOne('http://localhost:3000/api/auth/login');
      expect(req.request.body).toEqual({
        email: component.email,
        password: component.password,
      });
      req.flush({ access_token: 'jwt-123' });
      expect(localStorage.getItem('token')).toBe('jwt-123');
      expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
    });

    it('should set errorMessage and set isLoading false on error', () => {
      component.onLogin();
      const req = httpMock.expectOne('http://localhost:3000/api/auth/login');
      req.flush(
        { message: 'Invalid credentials' },
        { status: 401, statusText: 'Unauthorized' },
      );
      expect(component.isLoading).toBe(false);
      expect(component.errorMessage).toContain('Invalid credentials');
    });
  });
});
