import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AuditService } from './audit.service';
import { AuditLog, Organization, UserRole } from '@ssaif/data';

describe('AuditService', () => {
  let service: AuditService;

  const mockAuditRepo = {
    find: jest.fn(),
  };
  const mockOrgRepo = {
    find: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuditService,
        { provide: getRepositoryToken(AuditLog), useValue: mockAuditRepo },
        { provide: getRepositoryToken(Organization), useValue: mockOrgRepo },
      ],
    }).compile();

    service = module.get<AuditService>(AuditService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return audit logs for user org only when not OWNER', async () => {
      const logs = [{ id: '1', action: 'CREATE', organizationId: 'org-1' }];
      mockAuditRepo.find.mockResolvedValue(logs);
      const user = { organizationId: 'org-1', role: UserRole.ADMIN };

      const result = await service.findAll(user, { limit: 50 });

      expect(mockOrgRepo.find).not.toHaveBeenCalled();
      expect(mockAuditRepo.find).toHaveBeenCalledWith({
        where: { organizationId: expect.anything() },
        order: { timestamp: 'DESC' },
        take: 50,
      });
      expect(result).toEqual(logs);
    });

    it('should include child org logs for OWNER', async () => {
      mockOrgRepo.find.mockResolvedValue([{ id: 'org-child' }]);
      mockAuditRepo.find.mockResolvedValue([]);
      const user = { organizationId: 'org-1', role: UserRole.OWNER };

      await service.findAll(user);

      expect(mockOrgRepo.find).toHaveBeenCalledWith({
        where: { parent: { id: 'org-1' } },
      });
      expect(mockAuditRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { organizationId: expect.anything() },
          take: 100,
        }),
      );
    });
  });
});
