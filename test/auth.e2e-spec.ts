import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  const testEmail = `e2e_${Date.now()}@example.com`;
  const testPassword = 'TestPass123!';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /api/v1/auth/register — registers a new user', async () => {
    const res = await request(app.getHttpServer()).post('/api/v1/auth/register').send({
      fullName: 'E2E Test User',
      email: testEmail,
      password: testPassword,
    });
    expect(res.status).toBe(201);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.user.email).toBe(testEmail);
  });

  it('POST /api/v1/auth/login — logs in with correct credentials', async () => {
    const res = await request(app.getHttpServer()).post('/api/v1/auth/login').send({
      email: testEmail,
      password: testPassword,
    });
    expect(res.status).toBe(201);
    expect(res.body.data.accessToken).toBeDefined();
  });

  it('POST /api/v1/auth/login — rejects wrong password', async () => {
    const res = await request(app.getHttpServer()).post('/api/v1/auth/login').send({
      email: testEmail,
      password: 'WrongPassword!',
    });
    expect(res.status).toBe(401);
  });

  it('GET /api/v1/auth/me — rejects unauthenticated request', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });

  it('GET /api/v1/auth/me — returns profile for authenticated user', async () => {
    const login = await request(app.getHttpServer()).post('/api/v1/auth/login').send({
      email: testEmail,
      password: testPassword,
    });
    const token = login.body.data.accessToken;

    const res = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe(testEmail);
  });

  it('GET /api/v1/students — rejects a regular USER (role restriction)', async () => {
    const login = await request(app.getHttpServer()).post('/api/v1/auth/login').send({
      email: testEmail,
      password: testPassword,
    });
    const token = login.body.data.accessToken;

    const res = await request(app.getHttpServer())
      .get('/api/v1/students')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
  });
});
