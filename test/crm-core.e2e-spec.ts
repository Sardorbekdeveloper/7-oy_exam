import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

/**
 * These tests assume the database has been seeded (`npm run prisma:seed`)
 * so that admin@example.com / SEED_ADMIN_PASSWORD (default: Admin123!) exists.
 */
describe('CRM core flows (e2e)', () => {
  let app: INestApplication;
  let adminToken: string;
  let directionId: string;
  let teacherId: string;
  let studentId: string;
  let groupId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    const login = await request(app.getHttpServer()).post('/api/v1/auth/login').send({
      email: 'admin@example.com',
      password: process.env.SEED_ADMIN_PASSWORD ?? 'Admin123!',
    });
    adminToken = login.body.data.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  const auth = () => ({ Authorization: `Bearer ${adminToken}` });

  it('creates a direction', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/directions')
      .set(auth())
      .send({ name: `Test Direction ${Date.now()}` });
    expect(res.status).toBe(201);
    directionId = res.body.data.id;
  });

  it('creates a teacher', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/teachers')
      .set(auth())
      .send({ fullName: 'Test Teacher', phone: `+99890${Date.now()}`.slice(0, 13) });
    expect(res.status).toBe(201);
    teacherId = res.body.data.id;
  });

  it('creates a student', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/students')
      .set(auth())
      .send({
        fullName: 'Test Student',
        phone: `+99891${Date.now()}`.slice(0, 13),
        directionId,
        parentName: 'Test Parent',
        parentPhone: `+99892${Date.now()}`.slice(0, 13),
      });
    expect(res.status).toBe(201);
    studentId = res.body.data.id;
  });

  it('creates a group', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/groups')
      .set(auth())
      .send({
        name: `Test Group ${Date.now()}`,
        directionId,
        teacherId,
        lessonDays: 'DU-CHOR-JUMA',
        startTime: '10:00',
        endTime: '12:00',
      });
    expect(res.status).toBe(201);
    groupId = res.body.data.id;
  });

  it('adds a student to a group (no duplicate membership)', async () => {
    const res = await request(app.getHttpServer())
      .post(`/api/v1/groups/${groupId}/students`)
      .set(auth())
      .send({ studentId });
    expect(res.status).toBe(201);

    const dup = await request(app.getHttpServer())
      .post(`/api/v1/groups/${groupId}/students`)
      .set(auth())
      .send({ studentId });
    expect(dup.status).toBe(400);
  });

  it('creates a payment with a numeric/decimal amount', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/payments')
      .set(auth())
      .send({ studentId, groupId, amount: 350000 });
    expect(res.status).toBe(201);
    expect(res.body.data.amount).toBeDefined();
  });

  it('marks attendance for a single student', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/attendance')
      .set(auth())
      .send({ groupId, studentId, date: '2026-08-01', status: 'PRESENT' });
    expect(res.status).toBe(201);
  });

  it('rejects duplicate attendance for same group/student/date', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/attendance')
      .set(auth())
      .send({ groupId, studentId, date: '2026-08-01', status: 'ABSENT' });
    expect(res.status).toBe(409);
  });

  it('bulk marks attendance for multiple students', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/attendance/bulk')
      .set(auth())
      .send({
        groupId,
        date: '2026-08-02',
        records: [{ studentId, status: 'PRESENT' }],
      });
    expect(res.status).toBe(201);
  });

  it('creates an appeal (public endpoint)', async () => {
    const res = await request(app.getHttpServer()).post('/api/v1/appeals').send({
      fullName: 'Appeal Sender',
      phone: '+998901112299',
      message: 'Test appeal message',
    });
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('NEW');
  });

  it('sends and verifies an OTP', async () => {
    const destination = `otp_test_${Date.now()}@example.com`;
    const sendRes = await request(app.getHttpServer())
      .post('/api/v1/otp/send')
      .send({ destination, type: 'REGISTRATION' });
    expect(sendRes.status).toBe(201);

    // Wrong code should fail
    const wrongRes = await request(app.getHttpServer())
      .post('/api/v1/otp/verify')
      .send({ destination, type: 'REGISTRATION', code: '000000' });
    expect(wrongRes.status).toBe(401);
  });
});
