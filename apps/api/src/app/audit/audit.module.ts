import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLog, Organization } from '@ssaif/data';
import { AuditController } from './audit.controller';
import { AuditService } from './audit.service';

@Module({
  imports: [TypeOrmModule.forFeature([AuditLog, Organization])],
  controllers: [AuditController],
  providers: [AuditService],
})
export class AuditModule {}
