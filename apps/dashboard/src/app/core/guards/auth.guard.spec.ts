import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  let router: Router;
  const mockParseUrl = jest.fn((url: string) => ({ toString: () => url }));

  beforeEach(() => {
    mockParseUrl.mockClear();
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: { parseUrl: mockParseUrl } },
      ],
    });
    router = TestBed.inject(Router);
    localStorage.clear();
  });

  function runGuard() {
    return TestBed.runInInjectionContext(() =>
      authGuard(null as any, null as any),
    );
  }

  it('should allow access when token exists', () => {
    localStorage.setItem('token', 'some-jwt');
    const result = runGuard();
    expect(result).toBe(true);
    expect(mockParseUrl).not.toHaveBeenCalled();
  });

  it('should redirect to /login when no token', () => {
    const result = runGuard();
    expect(mockParseUrl).toHaveBeenCalledWith('/login');
    expect(result).toEqual(expect.objectContaining({ toString: expect.any(Function) }));
  });
});
