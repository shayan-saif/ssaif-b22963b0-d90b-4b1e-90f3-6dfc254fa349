import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { TasksService } from './tasks.service';
import { Task, Organization, UserRole, TaskStatus, TaskCategory } from '@ssaif/data';
import { NotFoundException, ForbiddenException } from '@nestjs/common';

describe('TasksService', () => {
  let service: TasksService;

  const mockTaskRepo = {
    createQueryBuilder: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
  };

  const mockOrgRepo = {
    find: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: getRepositoryToken(Task), useValue: mockTaskRepo },
        { provide: getRepositoryToken(Organization), useValue: mockOrgRepo },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a task scoped to user organization', async () => {
      const dto = { title: 'Test', description: 'Desc' };
      const user = { organizationId: 'org-1' };
      const createdTask = { id: '1', ...dto, organizationId: 'org-1' };

      mockTaskRepo.create.mockReturnValue(createdTask);
      mockTaskRepo.save.mockResolvedValue(createdTask);

      const result = await service.create(dto, user);

      expect(mockTaskRepo.create).toHaveBeenCalledWith({
        ...dto,
        organizationId: 'org-1',
      });
      expect(result).toEqual(createdTask);
    });
  });

  describe('update', () => {
    it('should throw NotFoundException when task not found', async () => {
      mockTaskRepo.findOne.mockResolvedValue(null);
      const user = { organizationId: 'org-1', role: UserRole.ADMIN };

      await expect(
        service.update('nonexistent', { title: 'New' }, user),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException for org mismatch', async () => {
      mockTaskRepo.findOne.mockResolvedValue({
        id: '1',
        organizationId: 'org-2',
      });
      mockOrgRepo.find.mockResolvedValue([]);
      const user = { organizationId: 'org-1', role: UserRole.ADMIN };

      await expect(
        service.update('1', { title: 'New' }, user),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should update task when authorized', async () => {
      const existingTask = {
        id: '1',
        title: 'Old',
        organizationId: 'org-1',
      };
      mockTaskRepo.findOne.mockResolvedValue(existingTask);
      mockOrgRepo.find.mockResolvedValue([]);
      mockTaskRepo.save.mockResolvedValue({ ...existingTask, title: 'New' });
      const user = { organizationId: 'org-1', role: UserRole.ADMIN };

      const result = await service.update('1', { title: 'New' }, user);

      expect(mockTaskRepo.save).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    it('should throw NotFoundException when task not found', async () => {
      mockTaskRepo.findOne.mockResolvedValue(null);
      const user = { organizationId: 'org-1', role: UserRole.OWNER };

      await expect(service.delete('nonexistent', user)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should delete task when authorized', async () => {
      const task = { id: '1', organizationId: 'org-1' };
      mockTaskRepo.findOne.mockResolvedValue(task);
      mockOrgRepo.find.mockResolvedValue([]);
      mockTaskRepo.remove.mockResolvedValue(task);
      const user = { organizationId: 'org-1', role: UserRole.OWNER };

      const result = await service.delete('1', user);

      expect(result).toEqual({ message: 'Task deleted successfully' });
    });
  });

  describe('findAll - OWNER visibility', () => {
    it('should include child org tasks for OWNER', async () => {
      const childOrg = { id: 'org-child' };
      mockOrgRepo.find.mockResolvedValue([childOrg]);

      const mockQb = {
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };
      mockTaskRepo.createQueryBuilder.mockReturnValue(mockQb);

      const user = { organizationId: 'org-1', role: UserRole.OWNER };
      await service.findAll(user);

      expect(mockQb.where).toHaveBeenCalledWith(
        'task.organizationId IN (:...orgIds)',
        { orgIds: ['org-1', 'org-child'] },
      );
    });

    it('should only show own org tasks for VIEWER', async () => {
      const mockQb = {
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };
      mockTaskRepo.createQueryBuilder.mockReturnValue(mockQb);

      const user = { organizationId: 'org-1', role: UserRole.VIEWER };
      await service.findAll(user);

      expect(mockQb.where).toHaveBeenCalledWith(
        'task.organizationId IN (:...orgIds)',
        { orgIds: ['org-1'] },
      );
    });
  });
});
