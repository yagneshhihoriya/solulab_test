import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
const request = require('supertest');
import { AppModule } from '../../src/app.module';

/**
 * E2E test suite covering the complete user journey:
 * Register → Login → Add Card → Make Payment → Check Metrics
 *
 * NOTE: Requires a running PostgreSQL instance.
 * Run: docker-compose up -d
 */
describe('Payment Provider E2E', () => {
  let app: INestApplication;
  let accessToken: string;
  let cardToken: string;
  let transactionId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  // ─── Auth Tests ────────────────────────────────────────────

  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: `e2e-test-${Date.now()}@example.com`,
          password: 'Test@1234',
          firstName: 'E2E',
          lastName: 'Tester',
        })
        .expect(201);

      expect(res.body.user).toBeDefined();
      expect(res.body.accessToken).toBeDefined();
      accessToken = res.body.accessToken;
    });

    it('should reject duplicate email', async () => {
      const email = `dup-test-${Date.now()}@example.com`;

      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email,
          password: 'Test@1234',
          firstName: 'Dup',
          lastName: 'Test',
        })
        .expect(201);

      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email,
          password: 'Test@1234',
          firstName: 'Dup',
          lastName: 'Test',
        })
        .expect(409);
    });

    it('should reject weak passwords', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: `weak-${Date.now()}@example.com`,
          password: '12345',
          firstName: 'Weak',
          lastName: 'Pass',
        })
        .expect(400);
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login with valid credentials', async () => {
      const email = `login-test-${Date.now()}@example.com`;

      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email,
          password: 'Test@1234',
          firstName: 'Login',
          lastName: 'Test',
        })
        .expect(201);

      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email, password: 'Test@1234' })
        .expect(200);

      expect(res.body.accessToken).toBeDefined();
    });

    it('should reject invalid credentials', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'Wrong@1234',
        })
        .expect(401);
    });
  });

  // ─── Cards Tests ───────────────────────────────────────────

  describe('POST /api/cards', () => {
    it('should reject requests without auth', async () => {
      await request(app.getHttpServer())
        .post('/api/cards')
        .send({
          cardNumber: '4111111111111111',
          cardholderName: 'Test User',
          expiryMonth: '12',
          expiryYear: '2030',
          cvv: '123',
        })
        .expect(401);
    });

    it('should add a valid card', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/cards')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          cardNumber: '4111111111111111',
          cardholderName: 'Test User',
          expiryMonth: '12',
          expiryYear: '2030',
          cvv: '123',
        })
        .expect(201);

      expect(res.body.token).toBeDefined();
      expect(res.body.cardNumberLastFour).toBe('1111');
      expect(res.body.cardBrand).toBe('VISA');
      // Should NEVER return encrypted data
      expect(res.body.encryptedCardNumber).toBeUndefined();
      expect(res.body.encryptedCvv).toBeUndefined();

      cardToken = res.body.token;
    });

    it('should reject invalid Luhn card number', async () => {
      await request(app.getHttpServer())
        .post('/api/cards')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          cardNumber: '4111111111111112',
          cardholderName: 'Test User',
          expiryMonth: '12',
          expiryYear: '2030',
          cvv: '123',
        })
        .expect(400);
    });

    it('should reject expired card', async () => {
      await request(app.getHttpServer())
        .post('/api/cards')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          cardNumber: '4111111111111111',
          cardholderName: 'Test User',
          expiryMonth: '01',
          expiryYear: '2020',
          cvv: '123',
        })
        .expect(400);
    });
  });

  describe('GET /api/cards', () => {
    it('should list user cards with masked data', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/cards')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
      // Verify no sensitive data leaked
      res.body.forEach((card: any) => {
        expect(card.encryptedCardNumber).toBeUndefined();
        expect(card.encryptedCvv).toBeUndefined();
        expect(card.cardNumberLastFour).toHaveLength(4);
      });
    });
  });

  // ─── Payment Tests ────────────────────────────────────────

  describe('POST /api/payments', () => {
    it('should initiate a payment', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/payments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          cardToken,
          amount: 99.99,
          currency: 'USD',
          description: 'E2E test payment',
          idempotencyKey: `idem-${Date.now()}`,
        })
        .expect(201);

      expect(res.body.id).toBeDefined();
      expect(res.body.amount).toBe(99.99);
      expect(['CAPTURED', 'FAILED']).toContain(res.body.status);

      transactionId = res.body.id;
    });

    it('should return same response for duplicate idempotency key', async () => {
      const idempotencyKey = `idem-dup-${Date.now()}`;

      const res1 = await request(app.getHttpServer())
        .post('/api/payments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          cardToken,
          amount: 50.0,
          currency: 'USD',
          description: 'Idempotency test',
          idempotencyKey,
        })
        .expect(201);

      const res2 = await request(app.getHttpServer())
        .post('/api/payments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          cardToken,
          amount: 50.0,
          currency: 'USD',
          description: 'Idempotency test',
          idempotencyKey,
        })
        .expect(201);

      // Same transaction ID should be returned (idempotent)
      expect(res1.body.id).toBe(res2.body.id);
    });

    it('should reject payment with invalid card token', async () => {
      await request(app.getHttpServer())
        .post('/api/payments')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          cardToken: 'tok_invalid',
          amount: 10.0,
          currency: 'USD',
          idempotencyKey: `idem-${Date.now()}`,
        })
        .expect(403);
    });

    it('should reject payment without authentication', async () => {
      await request(app.getHttpServer())
        .post('/api/payments')
        .send({
          cardToken: 'tok_any',
          amount: 10.0,
          currency: 'USD',
          idempotencyKey: `idem-${Date.now()}`,
        })
        .expect(401);
    });
  });

  describe('GET /api/payments/:id', () => {
    it('should return transaction details with history', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/payments/${transactionId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.id).toBe(transactionId);
      expect(res.body.history).toBeDefined();
      expect(Array.isArray(res.body.history)).toBe(true);
      expect(res.body.history.length).toBeGreaterThan(0);
    });
  });

  describe('GET /api/payments', () => {
    it('should list user transactions with pagination', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/payments?page=1&limit=10')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.data).toBeDefined();
      expect(res.body.total).toBeDefined();
      expect(res.body.page).toBe(1);
      expect(res.body.limit).toBe(10);
    });
  });

  // ─── Metrics & Health ─────────────────────────────────────

  describe('GET /api/metrics', () => {
    it('should return system metrics', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/metrics')
        .expect(200);

      expect(res.body.totalTransactions).toBeDefined();
      expect(res.body.successRate).toBeDefined();
      expect(res.body.uptime).toBeDefined();
      expect(res.body.transactionsByStatus).toBeDefined();
      expect(res.body.failureBreakdown).toBeDefined();
    });
  });

  describe('GET /api/health', () => {
    it('should return health status', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/health')
        .expect(200);

      expect(res.body.status).toBe('ok');
    });
  });
});
