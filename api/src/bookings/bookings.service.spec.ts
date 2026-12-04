import { jest } from '@jest/globals';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BookingsService } from './bookings.service';
import { Role } from '../../generated/prisma/enums';

const tomorrow = () => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

describe('BookingsService', () => {
  let service: BookingsService;

  const tx = {
    $queryRaw: jest.fn(),
    space: {
      findFirst: jest.fn(),
    },
    booking: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
  };

  const prisma = {
    $transaction: jest.fn(
      async (callback: (transaction: typeof tx) => Promise<unknown>) =>
        callback(tx),
    ),
    booking: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  const validDto = () => ({
    spaceId: 1,
    date: tomorrow(),
    startTime: '09:00',
    endTime: '10:00',
  });

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.booking.findMany.mockResolvedValue([]);
    prisma.booking.findUnique.mockResolvedValue(null);
    prisma.booking.update.mockResolvedValue({
      id: 10,
      status: 'CANCELLED',
    });
    tx.$queryRaw.mockResolvedValue([{ locked: 1 }]);
    tx.space.findFirst.mockResolvedValue({
      id: 1,
      name: 'Study Room A',
      isActive: true,
    });
    tx.booking.findFirst.mockResolvedValue(null);
    tx.booking.create.mockResolvedValue({
      id: 1,
      userId: 5,
      spaceId: 1,
    });
  });

  beforeAll(() => {
    service = new BookingsService(prisma as unknown as PrismaService);
  });

  it('returns only the authenticated patron bookings', async () => {
    prisma.booking.findMany.mockResolvedValue([]);

    await service.findMine(5);

    expect(prisma.booking.findMany).toHaveBeenCalledWith({
      where: { userId: 5 },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
      include: { space: true },
    });
  });

  it('returns all bookings for librarian listing', async () => {
    prisma.booking.findMany.mockResolvedValue([]);

    await service.findAll();

    expect(prisma.booking.findMany).toHaveBeenCalledWith({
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
  });

  it('rejects cancellation when the booking does not exist', async () => {
    prisma.booking.findUnique.mockResolvedValue(null);

    await expect(service.cancel(10, 5, Role.PATRON)).rejects.toBeInstanceOf(
      NotFoundException,
    );

    expect(prisma.booking.update).not.toHaveBeenCalled();
  });

  it('prevents a patron from cancelling another patron booking', async () => {
    prisma.booking.findUnique.mockResolvedValue({
      id: 10,
      userId: 7,
      status: 'CONFIRMED',
    });

    await expect(service.cancel(10, 5, Role.PATRON)).rejects.toBeInstanceOf(
      ForbiddenException,
    );

    expect(prisma.booking.update).not.toHaveBeenCalled();
  });

  it('rejects cancellation of a booking that is not confirmed', async () => {
    prisma.booking.findUnique.mockResolvedValue({
      id: 10,
      userId: 5,
      status: 'CANCELLED',
    });

    await expect(service.cancel(10, 5, Role.PATRON)).rejects.toBeInstanceOf(
      ConflictException,
    );

    expect(prisma.booking.update).not.toHaveBeenCalled();
  });

  it('allows the owner to cancel their confirmed booking', async () => {
    prisma.booking.findUnique.mockResolvedValue({
      id: 10,
      userId: 5,
      status: 'CONFIRMED',
    });

    await service.cancel(10, 5, Role.PATRON);

    expect(prisma.booking.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: { status: 'CANCELLED' },
      include: { space: true },
    });
  });

  it('allows a librarian to cancel a confirmed booking', async () => {
    prisma.booking.findUnique.mockResolvedValue({
      id: 10,
      userId: 7,
      status: 'CONFIRMED',
    });

    await service.cancel(10, 5, Role.LIBRARIAN);

    expect(prisma.booking.update).toHaveBeenCalledTimes(1);
  });

  it('creates a booking for the authenticated user', async () => {
    const dto = validDto();

    const result = await service.create(5, dto);

    expect(result).toEqual({
      id: 1,
      userId: 5,
      spaceId: 1,
    });

    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
    expect(tx.booking.create).toHaveBeenCalledTimes(1);
    expect(tx.booking.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 5,
          spaceId: 1,
        }),
        include: { space: true },
      }),
    );
  });

  it('rejects an invalid calendar date', async () => {
    const dto = { ...validDto(), date: '2026-02-30' };

    await expect(service.create(5, dto)).rejects.toBeInstanceOf(
      BadRequestException,
    );

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects a booking date in the past', async () => {
    const dto = { ...validDto(), date: '2020-01-01' };

    await expect(service.create(5, dto)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects malformed time values', async () => {
    const dto = { ...validDto(), startTime: '25:70' };

    await expect(service.create(5, dto)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an end time that is not later than the start', async () => {
    const dto = {
      ...validDto(),
      startTime: '10:00',
      endTime: '09:00',
    };

    await expect(service.create(5, dto)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects bookings for inactive or missing spaces', async () => {
    tx.space.findFirst.mockResolvedValue(null);

    await expect(service.create(5, validDto())).rejects.toBeInstanceOf(
      NotFoundException,
    );

    expect(tx.booking.create).not.toHaveBeenCalled();
  });

  it('rejects an overlapping confirmed booking', async () => {
    tx.booking.findFirst.mockResolvedValue({
      id: 10,
      status: 'CONFIRMED',
    });

    await expect(service.create(5, validDto())).rejects.toBeInstanceOf(
      ConflictException,
    );

    expect(tx.booking.create).not.toHaveBeenCalled();
  });

  it('uses strict overlap boundaries so adjacent bookings are allowed', async () => {
    const dto = validDto();

    await service.create(5, dto);

    expect(tx.booking.findFirst).toHaveBeenCalledWith({
      where: {
        spaceId: 1,
        date: new Date(`${dto.date}T00:00:00.000Z`),
        status: 'CONFIRMED',
        startTime: {
          lt: new Date('1970-01-01T10:00:00.000Z'),
        },
        endTime: {
          gt: new Date('1970-01-01T09:00:00.000Z'),
        },
      },
    });
  });
});
