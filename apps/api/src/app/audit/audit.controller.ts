import { Controller, Get, UseGuards, Request, Query } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RBACGuard, Roles } from '@ssaif/auth';
import { UserRole } from '@ssaif/data';
import { AuditService } from './audit.service';

@Controller('audit-log')
@UseGuards(AuthGuard('jwt'), RBACGuard)
export class AuditController {
  constructor(private auditService: AuditService) {}

  @Get()
  @Roles(UserRole.ADMIN)
  async getAuditLogs(@Request() req: any, @Query('limit') limit?: string) {
    return this.auditService.findAll(req.user, {
      limit: limit ? parseInt(limit, 10) : 100,
    });
  }
}
