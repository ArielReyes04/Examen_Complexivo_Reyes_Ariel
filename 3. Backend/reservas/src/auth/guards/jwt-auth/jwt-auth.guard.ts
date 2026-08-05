import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    // Agrega logging para depuración
    const request = context.switchToHttp().getRequest();
    console.log('📨 Headers:', request.headers);
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any) {
    if (err || !user) {
      console.error('❌ Error en autenticación JWT:', err || info);
      throw err || new UnauthorizedException('No autorizado');
    }
    return user;
  }
}