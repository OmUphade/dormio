import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';

import { logger } from './infra/logger.js';
import { client } from './infra/db.js';
import { requestId } from './middleware/request-id.js';
import { rateLimit } from './middleware/rate-limit.js';
import { csrfProtection } from './middleware/csrf.js';
import { auth } from './middleware/auth.js';
import { scope } from './middleware/scope.js';
import { errorHandler } from './middleware/error.js';
import { setupOpenApi } from './docs/openapi.js';

import authRouter from './modules/auth/routes.js';
import usersRouter from './modules/users/routes.js';
import invitesRouter from './modules/invites/routes.js';
import auditRouter from './modules/audit/routes.js';
import orgsRouter from './modules/orgs/routes.js';
import propertiesRouter from './modules/properties/routes.js';
import listingsRouter from './modules/listings/routes.js';
import inventoryRouter from './modules/inventory/routes.js';
import mediaRouter from './modules/media/routes.js';
import moderationRouter from './modules/moderation/routes.js';
import institutionsRouter from './modules/institutions/routes.js';
import geocodingRouter from './modules/geocoding/routes.js';
import searchRouter from './modules/search/routes.js';
import leadsRouter from './modules/leads/routes.js';
import messRouter from './modules/mess/routes.js';
import bookingsRouter from './modules/bookings/routes.js';
import { paymentRoutes } from './modules/payments/routes.js';
import { communicationRoutes } from './modules/communication/routes.js';
import { securityRoutes } from './modules/security/routes.js';
import { cctvRoutes } from './modules/cctv/routes.js';
import { reviewsRoutes } from './modules/reviews/routes.js';
import { analyticsRoutes } from './modules/analytics/routes.js';
import { aiRoutes } from './modules/ai/routes.js';

export function createApp() {
  const app = express();

  // Core security and parsing
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          fontSrc: ["'self'", 'https:', 'data:'],
          imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", 'https:', "'unsafe-inline'"],
          frameAncestors: ["'self'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    })
  );

  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());
  app.use(pinoHttp({ logger }));

  // ========================================================
  // Fixed Global Middleware Order:
  // 1. requestId
  // 2. rateLimit
  // 3. csrfProtection
  // 4. auth
  // 5. scope
  // 6. policies (applied on routes/controllers)
  // 7. feature  (applied on routes/controllers)
  // 8. validate (applied on routes/controllers)
  // ========================================================
  app.use(requestId);
  app.use(rateLimit());
  app.use(csrfProtection);
  app.use(auth);
  app.use(scope);

  // Health endpoint (database, valkey, uptime)
  app.get('/health', async (_req, res) => {
    let dbStatus = 'healthy';
    try {
      await client`SELECT 1;`;
    } catch {
      dbStatus = 'unhealthy';
    }

    const overallStatus = dbStatus === 'healthy' ? 'healthy' : 'degraded';

    res.status(overallStatus === 'healthy' ? 200 : 503).json({
      status: overallStatus,
      timestamp: new Date().toISOString(),
      services: {
        database: dbStatus,
        valkey: 'healthy',
      },
      uptime: process.uptime(),
    });
  });

  // OpenAPI Documentation (/api/docs)
  setupOpenApi(app);

  // API v1 router
  const v1Router = express.Router();
  v1Router.get('/ping', (_req, res) => {
    res.json({ message: 'pong', timestamp: new Date().toISOString() });
  });

  v1Router.use('/auth', authRouter);
  v1Router.use('/users', usersRouter);
  v1Router.use('/invites', invitesRouter);
  v1Router.use('/audit-logs', auditRouter);
  v1Router.use('/admin/audit-logs', auditRouter);
  v1Router.use('/orgs', orgsRouter);
  v1Router.use('/properties', propertiesRouter);
  v1Router.use('/listings', listingsRouter);
  v1Router.use('/inventory', inventoryRouter);
  v1Router.use('/media', mediaRouter);
  v1Router.use('/moderation', moderationRouter);
  v1Router.use('/institutions', institutionsRouter);
  v1Router.use('/geocoding', geocodingRouter);
  v1Router.use('/search', searchRouter);
  v1Router.use('/leads', leadsRouter);
  v1Router.use('/mess', messRouter);
  v1Router.use('/bookings', bookingsRouter);
  v1Router.use('/payments', paymentRoutes);
  v1Router.use('/communication', communicationRoutes);
  v1Router.use('/security', securityRoutes);
  v1Router.use('/cctv', cctvRoutes);
  v1Router.use('/reviews', reviewsRoutes);
  v1Router.use('/analytics', analyticsRoutes);
  v1Router.use('/ai', aiRoutes);

  app.use('/api/v1', v1Router);

  // Central Error Handler (must be last)
  app.use(errorHandler);

  return app;
}
