import { TaskStatus, TaskCategory } from './data';

export class CreateTaskDto {
  title!: string;
  description!: string;
  category?: TaskCategory;
}

export class UpdateTaskDto {
  title?: string;
  description?: string;
  status?: TaskStatus;
  category?: TaskCategory;
  position?: number;
}

export class LoginDto {
  email!: string;
  password!: string;
}
