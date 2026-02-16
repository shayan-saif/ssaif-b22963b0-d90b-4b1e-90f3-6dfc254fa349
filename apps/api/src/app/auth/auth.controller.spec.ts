import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;

  const mockAuthService = {
    login: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: mockAuthService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('login', () => {
    it('should call authService.login and return access_token', async () => {
      const credentials = {
        email: 'owner@turbovets.com',
        password: 'owner123',
      };
      mockAuthService.login.mockResolvedValue({ access_token: 'jwt-token' });

      const result = await controller.login(credentials);

      expect(authService.login).toHaveBeenCalledWith(credentials);
      expect(result).toEqual({ access_token: 'jwt-token' });
    });
  });
});
