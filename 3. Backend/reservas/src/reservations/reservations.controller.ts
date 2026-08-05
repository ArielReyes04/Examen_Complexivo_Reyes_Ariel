import { Controller, Get, Post, Body, Param, UseGuards, Request, HttpStatus, HttpCode } from '@nestjs/common';
import { ReservationsService } from './reservations.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth/jwt-auth.guard';

@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() createReservationDto: CreateReservationDto, @Request() req: any) {
    const usuarioId = req.user.userId;
    return this.reservationsService.create(createReservationDto, usuarioId);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/confirm')
  @HttpCode(HttpStatus.OK)
  confirm(@Param('id') id: string, @Request() req: any) {
    const usuarioId = req.user.userId;
    return this.reservationsService.confirm(id, usuarioId);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(@Param('id') id: string, @Request() req: any) {
    const usuarioId = req.user.userId;
    return this.reservationsService.cancel(id, usuarioId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('user')
  findUserReservations(@Request() req: any) {
    const usuarioId = req.user.userId;
    return this.reservationsService.findUserReservations(usuarioId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('tickets')
  findUserTickets(@Request() req: any) {
    const usuarioId = req.user.userId;
    return this.reservationsService.findUserTickets(usuarioId);
  }

  @Get('tickets/:id')
  findOneTicket(@Param('id') id: string) {
    return this.reservationsService.findOneTicket(id);
  }

  @Get()
  findAll() {
    return this.reservationsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.reservationsService.findOne(id);
  }
}
