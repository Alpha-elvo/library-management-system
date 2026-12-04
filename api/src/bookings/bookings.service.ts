import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '../../generated/prisma/enums';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBookingDto) {
    // Validate the calendar date.
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (!datePattern.test(dto.date)) {
      throw new BadRequestException('Invalid date format');
    }

    const date = new Date(`${dto.date}T00:00:00.000Z`);

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== dto.date
    ) {
      throw new BadRequestException('Invalid calendar date');
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    if (date < today) {
      throw new BadRequestException('Booking date cannot be in the past');
    }

    // Convert times into comparable minutes.
    const toMinutes = (time: string) => {
      const [hours, minutes] = time.split(':').map(Number);
      return hours * 60 + minutes;
    };
    const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (!timePattern.test(dto.startTime) || !timePattern.test(dto.endTime)) {
      throw new BadRequestException('Times must use HH:mm format');
    }
    const startMinutes = toMinutes(dto.startTime);
    const endMinutes = toMinutes(dto.endTime);

    if (endMinutes <= startMinutes) {
      throw new BadRequestException('End time must be later than start time');
    }

    // PostgreSQL TIME values are represented as UTC-based Date objects.
    const startTime = new Date(`1970-01-01T${dto.startTime}:00.000Z`);

    const endTime = new Date(`1970-01-01T${dto.endTime}:00.000Z`);
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`
    WITH lock_acquired AS (
      SELECT pg_advisory_xact_lock(
        ${dto.spaceId},
        hashtext(${dto.date})
      )
    )
    SELECT 1::int AS locked
    FROM lock_acquired
  `;

      // Confirm the space exists and is active.
      const space = await tx.space.findFirst({
        where: {
          id: dto.spaceId,
          isActive: true,
        },
      });

      if (!space) {
        throw new NotFoundException('Active space not found');
      }

      // Check for an overlapping confirmed booking.
      const overlappingBooking = await tx.booking.findFirst({
        where: {
          spaceId: dto.spaceId,
          date,
          status: 'CONFIRMED',
          startTime: {
            lt: endTime,
          },
          endTime: {
            gt: startTime,
          },
        },
      });

      if (overlappingBooking) {
        throw new ConflictException(
          'This space is already booked for the selected time',
        );
      }

      // Create the booking using the authenticated user's ID.
      return tx.booking.create({
        data: {
          userId,
          spaceId: dto.spaceId,
          date,
          startTime,
          endTime,
        },
        include: {
          space: true,
        },
      });
    });
  }

  async findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
      include: { space: true },
    });
  }

  async findAll() {
    return this.prisma.booking.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        space: true,
      },
    });
  }

  async cancel(id: number, userId: number, role: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    if (role !== Role.LIBRARIAN && booking.userId !== userId) {
      throw new ForbiddenException("You cannot cancel another user's booking");
    }

    if (booking.status !== 'CONFIRMED') {
      throw new ConflictException('Only confirmed bookings can be cancelled');
    }

    return this.prisma.booking.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include: { space: true },
    });
  }
}
