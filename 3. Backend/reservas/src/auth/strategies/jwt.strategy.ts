import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../auth.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private authService: AuthService,
  ) {
    // Spring Boot firma con Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret))
    // — decodifica la cadena Base64 a bytes raw y los usa como clave HMAC
    const secretBase64 = configService.get<string>('JWT_SECRET') || 'dHVDbGF2ZVNlY3JldGFEZUFsTWVub3MyNTZCaXRzUGFyYUhNQUNTSEEyNTZTZWd1cmlkYWQ=';
    const secretBuffer = Buffer.from(secretBase64, 'base64');

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secretBuffer,
    });
  }

  async validate(payload: any) {
    if (!payload) {
      throw new UnauthorizedException('Payload de token vacío');
    }

    const userId = payload.sub || payload.adminId || payload.userId || payload.id || 'user-1';
    const username = payload.username || payload.email || 'usuario';
    const roles = payload.roles || (payload.type ? [payload.type] : []);

    const user = await this.authService.validateUser({
      sub: String(userId),
      username,
      version: payload.version || 1,
      roles,
    });

    if (!user) {
      throw new UnauthorizedException('Usuario no válido');
    }
    return user;
  }
}