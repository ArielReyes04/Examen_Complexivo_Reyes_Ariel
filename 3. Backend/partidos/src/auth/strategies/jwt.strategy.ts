import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { AuthService, JwtPayload } from '../auth.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    private authService: AuthService,
  ) {
    const secretBase64 = configService.get<string>('JWT_SECRET');
    if (!secretBase64) {
      throw new Error('JWT_SECRET no está definida en variables de entorno');
    }

    // Decodificar la clave Base64 a un Buffer (igual que Spring Boot)
    const secret = Buffer.from(secretBase64, 'base64');

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret, 
    });
  }

  async validate(payload: JwtPayload) {
    console.log('🔍 Payload recibido:', payload);
    if (!payload.roles) payload.roles = [];

    const user = await this.authService.validateUser(payload);
    if (!user) {
      throw new UnauthorizedException('Usuario no válido');
    }
    return user;
  }
}