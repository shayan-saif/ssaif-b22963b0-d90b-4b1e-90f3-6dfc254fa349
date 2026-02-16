import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { UserRole, TaskStatus, TaskCategory } from './data';

@Entity()
export class Organization {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name!: string;

  @ManyToOne(() => Organization, (org) => org.children, { nullable: true })
  parent!: Organization;

  @OneToMany(() => Organization, (org) => org.parent)
  children!: Organization[];

  @OneToMany(() => User, (user) => user.organization)
  users!: User[];
}

@Entity()
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ unique: true })
  email!: string;

  @Column()
  password!: string;

  // TODO change to enum when swapping for PostgreSQL (sqlite does not support enums)
  @Column({ type: 'varchar', default: UserRole.VIEWER })
  role!: UserRole;

  @Column()
  organizationId!: string;

  @ManyToOne(() => Organization, (org) => org.users)
  @JoinColumn({ name: 'organizationId' })
  organization!: Organization;
}

@Entity()
export class Task {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  title!: string;

  @Column('text')
  description!: string;

  @Column({ type: 'varchar', default: TaskStatus.OPEN })
  status!: TaskStatus;

  @Column({ type: 'varchar', default: TaskCategory.WORK })
  category!: TaskCategory;

  @Column({ type: 'integer', default: 0 })
  position!: number;

  @Column()
  organizationId!: string;

  @ManyToOne(() => Organization)
  @JoinColumn({ name: 'organizationId' })
  organization!: Organization;

  @CreateDateColumn()
  createdAt!: Date;
}

@Entity()
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  action!: string;

  @Column()
  entityType!: string;

  @Column()
  entityId!: string;

  @Column({ nullable: true })
  userId!: string;

  @Column()
  organizationId!: string;

  @Column('simple-json', { nullable: true })
  details!: Record<string, any>;

  @CreateDateColumn()
  timestamp!: Date;
}
