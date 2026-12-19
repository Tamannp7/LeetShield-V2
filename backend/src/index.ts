import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { connectDatabase } from './config/db';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/authRoutes';
import extensionRoutes from './routes/extensionRoutes';
import submissionRoutes from './routes/submissionRoutes';
import questionRoutes from './routes/questionRoutes';
import analyticsRoutes from './routes/analyticsRoutes';
import aiRoutes from './routes/aiRoutes';

const app = express();
app.set('trust proxy',env.trustProxyHops);
app.disable('x-powered-by');

app.use(helmet());
app.use(
  cors({
    origin: [env.frontendUrl, env.extensionId ? 'chrome-extension://'+env.extensionId : /^chrome-extension:\/\/[a-p]{32}$/],
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);
app.use(['/api/auth/login','/api/auth/register'],rateLimit({
 windowMs:15*60*1000,max:20,standardHeaders:true,legacyHeaders:false,
 message:{error:'Too many authentication attempts; please try again later.'}
}));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'leetshield-backend',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/extension', extensionRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/ai', aiRoutes);

app.use(errorHandler);

if (require.main === module) {
  connectDatabase().then(() => {
    app.listen(env.port, () => {
      console.log(`LeetShield backend running on http://localhost:${env.port}`);
    });
  });
}

export default app;
