import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service.js';
import { AuthenticatedRequest, IS_PUBLIC } from './auth.decorators.js';

/**
 * Requires a valid bearer token on every route not marked @Public().
 * The user is loaded on each request, so a deleted account stops working at once.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly users: UsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const [scheme, token] = request.headers.authorization?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException();
    }

    const userId = await this.jwt
      .verifyAsync<{ sub: string }>(token)
      .then((payload) => payload.sub)
      .catch(() => null);
    const user = userId ? await this.users.findById(userId) : null;
    if (!user) {
      throw new UnauthorizedException();
    }

    request.user = { id: user.id as string, email: user.email };
    return true;
  }
}
