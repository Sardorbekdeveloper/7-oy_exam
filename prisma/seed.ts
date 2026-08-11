import { PrismaClient, Role, AttendanceStatus, PaymentStatus, AppealStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function upsertUser(email: string, fullName: string, role: Role, password: string) {
  const passwordHash = await bcrypt.hash(password, 10);
  return prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, fullName, role, passwordHash, isActive: true },
  });
}

async function upsertDirection(name: string, description: string) {
  return prisma.direction.upsert({
    where: { name },
    update: {},
    create: { name, description },
  });
}

async function main() {
  console.log('🌱 Seeding database...');

  // ---------------- Users ----------------
  await upsertUser(
    'superadmin@example.com',
    'Super Admin',
    Role.SUPERADMIN,
    process.env.SEED_SUPERADMIN_PASSWORD ?? 'Superadmin123!',
  );
  await upsertUser(
    'admin@example.com',
    'Admin User',
    Role.ADMIN,
    process.env.SEED_ADMIN_PASSWORD ?? 'Admin123!',
  );
  await upsertUser(
    'user@example.com',
    'Oddiy Foydalanuvchi',
    Role.USER,
    process.env.SEED_USER_PASSWORD ?? 'User123!',
  );
  console.log('✅ Users seeded');

  // ---------------- Directions ----------------
  const math = await upsertDirection('Matematika', "Matematika fanidan chuqurlashtirilgan kurs");
  const mother = await upsertDirection('Ona tili', "Ona tili va adabiyot kursi");
  const it = await upsertDirection('Informatika', "Dasturlash va IT asoslari kursi");
  console.log('✅ Directions seeded');

  // ---------------- Teachers ----------------
  const teacherData = [
    { fullName: 'Sardor Alimov', phone: '+998901111111' },
    { fullName: 'Malika Yusupova', phone: '+998901111112' },
    { fullName: 'Jasur Toshmatov', phone: '+998901111113' },
  ];
  const teachers = [];
  for (const t of teacherData) {
    const teacher = await prisma.teacher.upsert({
      where: { phone: t.phone },
      update: {},
      create: t,
    });
    teachers.push(teacher);
  }
  console.log('✅ Teachers seeded');

  // ---------------- Groups ----------------
  const groupData = [
    {
      name: 'Matematika-1',
      directionId: math.id,
      teacherId: teachers[0].id,
      lessonDays: 'DU-CHOR-JUMA',
      startTime: '09:00',
      endTime: '11:00',
    },
    {
      name: 'Ona tili-1',
      directionId: mother.id,
      teacherId: teachers[1].id,
      lessonDays: 'SESH-PAY-SHAN',
      startTime: '14:00',
      endTime: '16:00',
    },
    {
      name: 'Informatika-1',
      directionId: it.id,
      teacherId: teachers[2].id,
      lessonDays: 'DU-CHOR-JUMA',
      startTime: '16:00',
      endTime: '18:00',
    },
  ];
  const groups = [];
  for (const g of groupData) {
    const existing = await prisma.group.findFirst({ where: { name: g.name, deletedAt: null } });
    const group = existing ?? (await prisma.group.create({ data: g }));
    groups.push(group);
  }
  console.log('✅ Groups seeded');

  // ---------------- Students ----------------
  const studentNames = [
    ['Aziza Karimova', '+998901234501'],
    ['Bekzod Rashidov', '+998901234502'],
    ['Dilnoza Yoqubova', '+998901234503'],
    ['Farrux Umarov', '+998901234504'],
    ['Gulbahor Nazarova', '+998901234505'],
  ];

  const students = [];
  for (const [fullName, phone] of studentNames) {
    let student = await prisma.student.findFirst({ where: { phone, deletedAt: null } });
    if (!student) {
      student = await prisma.student.create({
        data: {
          fullName,
          phone,
          directionId: groups[students.length % groups.length].directionId,
          parentName: `${fullName.split(' ')[0]}ning otasi`,
          parentPhone: phone.replace(/\d{2}$/, '99'),
        },
      });
    }
    students.push(student);
  }
  console.log('✅ Students seeded');

  // ---------------- Group memberships ----------------
  for (let i = 0; i < students.length; i++) {
    const group = groups[i % groups.length];
    const existing = await prisma.groupStudent.findFirst({
      where: { groupId: group.id, studentId: students[i].id, status: 'ACTIVE' },
    });
    if (!existing) {
      await prisma.groupStudent.create({
        data: { groupId: group.id, studentId: students[i].id, status: 'ACTIVE' },
      });
    }
  }
  console.log('✅ Group memberships seeded');

  // ---------------- Payments ----------------
  for (let i = 0; i < students.length; i++) {
    if (i % 2 === 0) {
      const group = groups[i % groups.length];
      const existing = await prisma.payment.findFirst({
        where: { studentId: students[i].id, groupId: group.id },
      });
      if (!existing) {
        await prisma.payment.create({
          data: {
            studentId: students[i].id,
            groupId: group.id,
            teacherId: group.teacherId,
            amount: 500000,
            status: PaymentStatus.PAID,
            description: 'Oylik to\'lov',
          },
        });
      }
    }
  }
  console.log('✅ Payments seeded');

  // ---------------- Attendance ----------------
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 0; i < students.length; i++) {
    const group = groups[i % groups.length];
    const existing = await prisma.attendance.findUnique({
      where: {
        groupId_studentId_date: { groupId: group.id, studentId: students[i].id, date: today },
      },
    });
    if (!existing) {
      await prisma.attendance.create({
        data: {
          groupId: group.id,
          studentId: students[i].id,
          date: today,
          status: i % 3 === 0 ? AttendanceStatus.ABSENT : AttendanceStatus.PRESENT,
        },
      });
    }
  }
  console.log('✅ Attendance seeded');

  // ---------------- Appeals ----------------
  const appealCount = await prisma.appeal.count();
  if (appealCount === 0) {
    await prisma.appeal.createMany({
      data: [
        {
          fullName: 'Nodira Xolova',
          phone: '+998901234599',
          message: "Farzandimni Informatika guruhiga yozdirmoqchiman",
          status: AppealStatus.NEW,
        },
        {
          fullName: 'Otabek Yusupov',
          phone: '+998901234598',
          message: "To'lov muddati haqida savolim bor",
          status: AppealStatus.IN_PROGRESS,
        },
      ],
    });
    console.log('✅ Appeals seeded');
  }

  console.log('🎉 Seeding complete!');
  console.log('----------------------------------------');
  console.log('Default credentials (development only):');
  console.log('  SUPERADMIN: superadmin@example.com / (SEED_SUPERADMIN_PASSWORD env or Superadmin123!)');
  console.log('  ADMIN:      admin@example.com / (SEED_ADMIN_PASSWORD env or Admin123!)');
  console.log('  USER:       user@example.com / (SEED_USER_PASSWORD env or User123!)');
  console.log('----------------------------------------');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
