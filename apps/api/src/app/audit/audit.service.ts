import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { AuditLog, Organization, UserRole } from '@ssaif/data';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private auditRepo: Repository<AuditLog>,
    @InjectRepository(Organization)
    private orgRepo: Repository<Organization>,
  ) {}

  async findAll(
    user: { organizationId: string; role: UserRole },
    options?: { limit?: number },
  ) {
    const orgIds = [user.organizationId];

    if (user.role === UserRole.OWNER) {
      const childOrgs = await this.orgRepo.find({
        where: { parent: { id: user.organizationId } },
      });
      orgIds.push(...childOrgs.map((o) => o.id));
    }

    return this.auditRepo.find({
      where: { organizationId: In(orgIds) },
      order: { timestamp: 'DESC' },
      take: options?.limit || 100,
    });
  }
}
