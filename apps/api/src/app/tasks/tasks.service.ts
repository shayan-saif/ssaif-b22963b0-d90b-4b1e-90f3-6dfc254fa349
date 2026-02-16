import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Task,
  Organization,
  CreateTaskDto,
  UpdateTaskDto,
  UserRole,
} from '@ssaif/data';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private taskRepo: Repository<Task>,
    @InjectRepository(Organization)
    private orgRepo: Repository<Organization>,
  ) {}

  async findAll(
    user: { organizationId: string; role: UserRole },
    filters?: { category?: string; search?: string },
  ) {
    const orgIds = await this.getAccessibleOrgIds(user);

    const queryBuilder = this.taskRepo
      .createQueryBuilder('task')
      .where('task.organizationId IN (:...orgIds)', { orgIds })
      .orderBy('task.position', 'ASC')
      .addOrderBy('task.createdAt', 'DESC');

    if (filters?.category) {
      queryBuilder.andWhere('task.category = :category', {
        category: filters.category,
      });
    }

    if (filters?.search) {
      queryBuilder.andWhere('task.title LIKE :search', {
        search: `%${filters.search}%`,
      });
    }

    return queryBuilder.getMany();
  }

  async create(
    taskData: CreateTaskDto,
    user: { organizationId: string },
  ) {
    const task = this.taskRepo.create({
      ...taskData,
      organizationId: user.organizationId,
    });
    return this.taskRepo.save(task);
  }

  async update(
    id: string,
    updateData: UpdateTaskDto,
    user: { organizationId: string; role: UserRole },
  ) {
    const task = await this.taskRepo.findOne({ where: { id } });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    const orgIds = await this.getAccessibleOrgIds(user);
    if (!orgIds.includes(task.organizationId)) {
      throw new ForbiddenException(
        'Cannot update tasks from another organization',
      );
    }

    Object.assign(task, updateData);
    return this.taskRepo.save(task);
  }

  async delete(
    id: string,
    user: { organizationId: string; role: UserRole },
  ) {
    const task = await this.taskRepo.findOne({ where: { id } });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    const orgIds = await this.getAccessibleOrgIds(user);
    if (!orgIds.includes(task.organizationId)) {
      throw new ForbiddenException(
        'Cannot delete tasks from another organization',
      );
    }

    await this.taskRepo.remove(task);
    return { message: 'Task deleted successfully' };
  }

  private async getAccessibleOrgIds(user: {
    organizationId: string;
    role: UserRole;
  }): Promise<string[]> {
    const orgIds = [user.organizationId];

    if (user.role === UserRole.OWNER) {
      const childOrgs = await this.orgRepo.find({
        where: { parent: { id: user.organizationId } },
      });
      orgIds.push(...childOrgs.map((o) => o.id));
    }

    return orgIds;
  }
}
