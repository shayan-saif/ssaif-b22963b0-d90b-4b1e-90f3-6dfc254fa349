import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { TasksService } from './tasks.service';
import { RBACGuard, Roles } from '@ssaif/auth';
import { UserRole, CreateTaskDto, UpdateTaskDto } from '@ssaif/data';

@Controller('tasks')
@UseGuards(AuthGuard('jwt'), RBACGuard)
export class TasksController {
  constructor(private tasksService: TasksService) {}

  @Get()
  @Roles(UserRole.VIEWER)
  async findAll(
    @Request() req: any,
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    return this.tasksService.findAll(req.user, { category, search });
  }

  @Post()
  @Roles(UserRole.ADMIN)
  async create(@Body() createTaskDto: CreateTaskDto, @Request() req: any) {
    return this.tasksService.create(createTaskDto, req.user);
  }

  @Put(':id')
  @Roles(UserRole.ADMIN)
  async update(
    @Param('id') id: string,
    @Body() updateTaskDto: UpdateTaskDto,
    @Request() req: any,
  ) {
    return this.tasksService.update(id, updateTaskDto, req.user);
  }

  @Delete(':id')
  @Roles(UserRole.OWNER)
  async delete(@Param('id') id: string, @Request() req: any) {
    return this.tasksService.delete(id, req.user);
  }
}
