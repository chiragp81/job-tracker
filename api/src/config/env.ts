import { z } from 'zod';

const envSchema = z.object({
  MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//, 'must be a MongoDB connection string'),
  /** Signs login tokens. HS256 needs a secret of at least 32 characters. */
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
  PORT: z.coerce.number().int().positive().default(3000),
  /** The web app's address, allowed to call this API from a browser. Comma-separated for several. */
  WEB_ORIGIN: z.string().default('http://localhost:4200'),
  /** scrypt work factor as a power of two. Lower it only in tests. */
  PASSWORD_COST: z.coerce.number().int().min(10).max(20).default(15),
});

export type Env = z.infer<typeof envSchema>;

/** Stops the app at startup when a setting is missing or wrong, naming each problem. */
export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `${issue.path.join('.')} ${issue.message}`);
    throw new Error(`Invalid environment: ${problems.join('; ')}`);
  }
  return result.data;
}
