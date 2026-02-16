import { DataSource } from 'typeorm';
import { join } from 'path';
import * as bcrypt from 'bcrypt';
import {
  Organization,
  User,
  Task,
  AuditLog,
  UserRole,
  TaskStatus,
  TaskCategory,
} from '@ssaif/data';

async function seed() {
  const dataSource = new DataSource({
    type: 'sqlite',
    database: join(__dirname, '..', '..', '..', 'db.sqlite'),
    entities: [Organization, User, Task, AuditLog],
    synchronize: true,
  });

  await dataSource.initialize();

  const orgRepo = dataSource.getRepository(Organization);
  const userRepo = dataSource.getRepository(User);
  const taskRepo = dataSource.getRepository(Task);
  const auditRepo = dataSource.getRepository(AuditLog);

  await auditRepo.clear();
  await taskRepo.clear();
  await userRepo.clear();
  await orgRepo.clear();

  const mainOrg = orgRepo.create({
    name: 'Main Veterans Association',
  });
  await orgRepo.save(mainOrg);

  const northOrg = orgRepo.create({
    name: 'North Region Branch',
    parent: mainOrg,
  });
  await orgRepo.save(northOrg);

  const southOrg = orgRepo.create({
    name: 'South Region Branch',
    parent: mainOrg,
  });
  await orgRepo.save(southOrg);

  const ownerPassword = await bcrypt.hash('owner123', 10);
  const owner = userRepo.create({
    email: 'owner@turbovets.com',
    password: ownerPassword,
    role: UserRole.OWNER,
    organization: mainOrg,
    organizationId: mainOrg.id,
  });
  await userRepo.save(owner);

  const mainViewer = userRepo.create({
    email: 'viewer@turbovets.com',
    password: await bcrypt.hash('viewer123', 10),
    role: UserRole.VIEWER,
    organization: mainOrg,
    organizationId: mainOrg.id,
  });
  await userRepo.save(mainViewer);

  const northAdmin = userRepo.create({
    email: 'admin-north@turbovets.com',
    password: await bcrypt.hash('admin123', 10),
    role: UserRole.ADMIN,
    organization: northOrg,
    organizationId: northOrg.id,
  });
  await userRepo.save(northAdmin);

  const northViewer = userRepo.create({
    email: 'viewer-north@turbovets.com',
    password: await bcrypt.hash('viewer123', 10),
    role: UserRole.VIEWER,
    organization: northOrg,
    organizationId: northOrg.id,
  });
  await userRepo.save(northViewer);

  const southAdmin = userRepo.create({
    email: 'admin-south@turbovets.com',
    password: await bcrypt.hash('admin123', 10),
    role: UserRole.ADMIN,
    organization: southOrg,
    organizationId: southOrg.id,
  });
  await userRepo.save(southAdmin);

  const southViewer = userRepo.create({
    email: 'viewer-south@turbovets.com',
    password: await bcrypt.hash('viewer123', 10),
    role: UserRole.VIEWER,
    organization: southOrg,
    organizationId: southOrg.id,
  });
  await userRepo.save(southViewer);

  const tasks = [
    {
      title: 'Initial Veteran Intake',
      description: 'Schedule and conduct initial consultation with new veteran client',
      status: TaskStatus.OPEN,
      category: TaskCategory.WORK,
      position: 0,
      organization: mainOrg,
    },
    {
      title: 'Process Benefits Application',
      description: 'Complete and submit VA benefits paperwork for pending cases',
      status: TaskStatus.IN_PROGRESS,
      category: TaskCategory.WORK,
      position: 1,
      organization: mainOrg,
    },
    {
      title: 'Follow-up Medical Records',
      description: 'Obtain required medical documentation from VA hospital',
      status: TaskStatus.DONE,
      category: TaskCategory.WORK,
      position: 2,
      organization: mainOrg,
    },
    {
      title: 'Team Meeting Preparation',
      description: 'Prepare quarterly review materials and agenda',
      status: TaskStatus.OPEN,
      category: TaskCategory.PERSONAL,
      position: 3,
      organization: mainOrg,
    },
    {
      title: 'North Region Case Review',
      description: 'Review open cases from the north regional branch',
      status: TaskStatus.IN_PROGRESS,
      category: TaskCategory.WORK,
      position: 0,
      organization: northOrg,
    },
    {
      title: 'South Region Outreach',
      description: 'Plan community outreach events for the south region',
      status: TaskStatus.OPEN,
      category: TaskCategory.WORK,
      position: 0,
      organization: southOrg,
    },
  ];

  for (const taskData of tasks) {
    const { organization, ...rest } = taskData as {
      organization: { id: string };
      title: string;
      description: string;
      status: TaskStatus;
      category: TaskCategory;
      position: number;
    };
    const task = taskRepo.create({
      ...rest,
      organizationId: organization.id,
    });
    await taskRepo.save(task);
  }

  console.log('Database seeded successfully!\n');

  const users = [
    { user: owner, org: mainOrg },
    { user: mainViewer, org: mainOrg },
    { user: northAdmin, org: northOrg },
    { user: northViewer, org: northOrg },
    { user: southAdmin, org: southOrg },
    { user: southViewer, org: southOrg },
  ];

  console.log('Organizations:');
  console.log(`  Main (parent):  ${mainOrg.id}`);
  console.log(`  North (child):  ${northOrg.id}`);
  console.log(`  South (child):  ${southOrg.id}`);

  console.log('\nUsers & RBAC:');
  console.log(
    '  Email                          | Role   | Organization       | Password',
  );
  console.log('  ' + '-'.repeat(80));
  for (const { user, org } of users) {
    console.log(
      `  ${user.email.padEnd(32)}| ${user.role.padEnd(7)}| ${org.name.padEnd(19)}| ${user.role.toLowerCase()}123`,
    );
  }

  console.log('\nRBAC Test Scenarios:');
  console.log(
    '  1. owner@turbovets.com can see tasks in Main, North, AND South (OWNER hierarchy)',
  );
  console.log(
    '  2. admin-north@turbovets.com can create/update tasks in North only',
  );
  console.log(
    '  3. admin-north@turbovets.com CANNOT access Main or South tasks (org boundary)',
  );
  console.log(
    '  4. viewer-south@turbovets.com can only read South tasks (VIEWER + org boundary)',
  );
  console.log(
    '  5. viewer@turbovets.com CANNOT delete tasks (insufficient role)',
  );

  await dataSource.destroy();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
