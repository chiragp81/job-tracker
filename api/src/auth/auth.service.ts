import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserDocument } from '../users/user.schema.js';
import { UsersService } from '../users/users.service.js';
import { AuthResult, Credentials } from './auth.schemas.js';
import { PasswordHasher } from './password-hasher.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly passwords: PasswordHasher,
    private readonly jwt: JwtService,
  ) {}

  async register({ email, password }: Credentials): Promise<AuthResult> {
    const user = await this.users.create(email, await this.passwords.hash(password));
    return this.signIn(user);
  }

  /** The same answer for an unknown email and a wrong password, after the same work. */
  async login({ email, password }: Credentials): Promise<AuthResult> {
    const user = await this.users.findByEmail(email);
    const matches = await this.passwords.verify(password, user?.passwordHash);
    if (!user || !matches) {
      throw new UnauthorizedException('Invalid email or password.');
    }
    return this.signIn(user);
  }

  private async signIn(user: UserDocument): Promise<AuthResult> {
    const id = user.id as string;
    return {
      accessToken: await this.jwt.signAsync({ sub: id }),
      user: { id, email: user.email },
    };
  }
}
