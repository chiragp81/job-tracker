import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { Env } from './config/env.js';

/** Everything requests pass through, shared by the real server and the end-to-end tests. */
export function configureApp(app: INestApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);
  const origins = config
    .get('WEB_ORIGIN', { infer: true })
    .split(',')
    .map((origin) => origin.trim());

  app.use(helmet());
  app.enableCors({ origin: origins });
  app.useGlobalPipes(new StandardSchemaValidationPipe());
}
