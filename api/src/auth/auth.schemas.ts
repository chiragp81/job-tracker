import { z } from 'zod';

export const credentialsSchema = z.strictObject({
  // Tidy first, then validate: surrounding spaces and capitals are not errors.
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password: z.string().min(8).max(128),
});
export type Credentials = z.infer<typeof credentialsSchema>;

/** The signed-in user, as attached to each request and returned to the client. */
export interface AuthUser {
  id: string;
  email: string;
}

export interface AuthResult {
  accessToken: string;
  user: AuthUser;
}
