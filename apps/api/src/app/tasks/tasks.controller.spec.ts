import { Test, TestingModule } from '@nestjs/testing';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';
import { Reflector } from '@nestjs/core';

describe('TasksController', () => {
  let controller: TasksController;
  let service: TasksService;

  const mockTasksService = {
    findAll: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TasksController],
      providers: [
        { provide: TasksService, useValue: mockTasksService },
        Reflector,
      ],
    }).compile();

    controller = module.get<TasksController>(TasksController);
    service = module.get<TasksService>(TasksService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should call service.findAll with user and filters', async () => {
      const mockUser = { role: 'VIEWER', organizationId: 'org-1' };
      const mockTasks = [{ id: '1', title: 'Test' }];
      mockTasksService.findAll.mockResolvedValue(mockTasks);

      const result = await controller.findAll(
        { user: mockUser },
        'WORK',
        'test',
      );

      expect(service.findAll).toHaveBeenCalledWith(mockUser, {
        category: 'WORK',
        search: 'test',
      });
      expect(result).toEqual(mockTasks);
    });
  });

  describe('create', () => {
    it('should call service.create with dto and user', async () => {
      const dto = { title: 'New Task', description: 'Desc' };
      const mockUser = { role: 'ADMIN', organizationId: 'org-1' };
      const created = { id: '1', ...dto };
      mockTasksService.create.mockResolvedValue(created);

      const result = await controller.create(dto, { user: mockUser });

      expect(service.create).toHaveBeenCalledWith(dto, mockUser);
      expect(result).toEqual(created);
    });
  });

  describe('update', () => {
    it('should call service.update with id, dto and user', async () => {
      const dto = { title: 'Updated' };
      const mockUser = { role: 'ADMIN', organizationId: 'org-1' };
      mockTasksService.update.mockResolvedValue({ id: '1', ...dto });

      await controller.update('1', dto, { user: mockUser });

      expect(service.update).toHaveBeenCalledWith('1', dto, mockUser);
    });
  });

  describe('delete', () => {
    it('should call service.delete with id and user', async () => {
      const mockUser = { role: 'OWNER', organizationId: 'org-1' };
      mockTasksService.delete.mockResolvedValue({
        message: 'Task deleted successfully',
      });

      await controller.delete('1', { user: mockUser });

      expect(service.delete).toHaveBeenCalledWith('1', mockUser);
    });
  });
});
