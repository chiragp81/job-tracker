import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser, Public } from './auth.decorators.js';
import {
  type AuthResult,
  type AuthUser,
  type Credentials,
  credentialsSchema,
} from './auth.schemas.js';
import { AuthService } from './auth.service.js';

/** Guessing passwords is slow already; this also caps attempts per address. */
const SIGN_IN_LIMIT = { default: { limit: 10, ttl: 60_000 } };

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle(SIGN_IN_LIMIT)
  @Post('register')
  register(@Body({ schema: credentialsSchema }) credentials: Credentials): Promise<AuthResult> {
    return this.auth.register(credentials);
  }

  @Public()
  @Throttle(SIGN_IN_LIMIT)
  @Post('login')
  @HttpCode(200)
  login(@Body({ schema: credentialsSchema }) credentials: Credentials): Promise<AuthResult> {
    return this.auth.login(credentials);
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser): AuthUser {
    return user;
  }
}
