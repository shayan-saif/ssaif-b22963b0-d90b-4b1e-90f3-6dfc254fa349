import {
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  UpdateEvent,
  RemoveEvent,
  DataSource,
  EntityManager,
} from 'typeorm';
import { Task, AuditLog } from '@ssaif/data';
import { Injectable } from '@nestjs/common';

@Injectable()
@EventSubscriber()
export class AuditSubscriber implements EntitySubscriberInterface<Task> {
  constructor(private dataSource: DataSource) {
    dataSource.subscribers.push(this);
  }

  listenTo() {
    return Task;
  }

  async afterInsert(event: InsertEvent<Task>) {
    await this.createAuditLog(event.manager, 'CREATE', event.entity, {
      title: event.entity.title,
      status: event.entity.status,
      category: event.entity.category,
    });
  }

  async afterUpdate(event: UpdateEvent<Task>) {
    if (!event.entity) return;

    const updatedFields = event.updatedColumns?.map(
      (col) => col.propertyName,
    );

    await this.createAuditLog(
      event.manager,
      'UPDATE',
      event.entity as Task,
      { updatedFields },
    );
  }

  async afterRemove(event: RemoveEvent<Task>) {
    if (!event.entity) return;

    await this.createAuditLog(event.manager, 'DELETE', event.entity, {
      title: event.entity.title,
    });
  }

  private async createAuditLog(
    manager: EntityManager,
    action: string,
    task: Task,
    details: Record<string, unknown>,
  ) {
    try {
      console.log(
        `[Audit] ${action} Task id=${task.id ?? 'unknown'} organizationId=${task.organizationId}`,
        details,
      );
      const auditRepo = manager.getRepository(AuditLog);
      const auditLog = auditRepo.create({
        action,
        entityType: 'Task',
        entityId: task.id || 'unknown',
        organizationId: task.organizationId,
        details,
      });
      await auditRepo.save(auditLog);
    } catch (err) {
      console.error('[AuditSubscriber] Failed to write audit log:', err);
    }
  }
}
