import { HttpRequest, HttpResponse } from '@angular/common/http';
import { of } from 'rxjs';
import { authInterceptor } from './auth-interceptor';

describe('authInterceptor', () => {
  const mockNext = jest.fn();

  beforeEach(() => {
    mockNext.mockClear();
    localStorage.clear();
  });

  function runInterceptor(req: HttpRequest<unknown>) {
    mockNext.mockImplementation((r: HttpRequest<unknown>) =>
      of(new HttpResponse({ status: 200 })),
    );
    return authInterceptor(req, mockNext);
  }

  it('should add Authorization header when token exists', (done) => {
    localStorage.setItem('token', 'my-jwt-token');
    const req = new HttpRequest('GET', '/api/tasks');

    runInterceptor(req).subscribe({
      next: () => {
        expect(mockNext).toHaveBeenCalledTimes(1);
        const intercepted = mockNext.mock.calls[0][0] as HttpRequest<unknown>;
        expect(intercepted.headers.get('Authorization')).toBe('Bearer my-jwt-token');
        done();
      },
      error: done.fail,
    });
  });

  it('should pass request unchanged when no token', (done) => {
    const req = new HttpRequest('GET', '/api/tasks');

    runInterceptor(req).subscribe({
      next: () => {
        expect(mockNext).toHaveBeenCalledTimes(1);
        const intercepted = mockNext.mock.calls[0][0] as HttpRequest<unknown>;
        expect(intercepted).toBe(req);
        expect(intercepted.headers.has('Authorization')).toBe(false);
        done();
      },
      error: done.fail,
    });
  });

  it('should not add header when token is missing', (done) => {
    const req = new HttpRequest('GET', '/api/tasks');

    runInterceptor(req).subscribe({
      next: () => {
        const intercepted = mockNext.mock.calls[0][0] as HttpRequest<unknown>;
        expect(intercepted.headers.has('Authorization')).toBe(false);
        done();
      },
      error: done.fail,
    });
  });
});
