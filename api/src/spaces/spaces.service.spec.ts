import { jest } from '@jest/globals';
import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client';
import { SpacesService } from './spaces.service';
import { PrismaService } from '../prisma/prisma.service';

describe('SpacesService', () => {
  let service: SpacesService;

  const prisma = {
    space: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new SpacesService(
      prisma as unknown as PrismaService,
    );
  });

  describe('create', () => {
    it('creates a space with default capacity of 1', async () => {
      const createdSpace = {
        id: 1,
        name: 'Study Room A',
        description: 'Quiet study area',
        capacity: 1,
        isActive: true,
      };

      prisma.space.create.mockResolvedValue(createdSpace);

      const result = await service.create({
        name: 'Study Room A',
        description: 'Quiet study area',
      });

      expect(result).toEqual(createdSpace);
      expect(prisma.space.create).toHaveBeenCalledWith({
        data: {
          name: 'Study Room A',
          description: 'Quiet study area',
          capacity: 1,
        },
      });
    });

    it('rejects duplicate space names', async () => {
      const duplicateError =
        new Prisma.PrismaClientKnownRequestError(
          'Unique constraint failed',
          {
            code: 'P2002',
            clientVersion: '7.10.1',
          },
        );

      prisma.space.create.mockRejectedValue(duplicateError);

      await expect(
        service.create({ name: 'Study Room A' }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('findAll', () => {
    it('returns only active spaces ordered by name', async () => {
      const spaces = [
        { id: 1, name: 'Study Room A', isActive: true },
      ];

      prisma.space.findMany.mockResolvedValue(spaces);

      const result = await service.findAll();

      expect(result).toEqual(spaces);
      expect(prisma.space.findMany).toHaveBeenCalledWith({
        where: { isActive: true },
        orderBy: { name: 'asc' },
      });
    });
  });

  describe('findOne', () => {
    it('throws when an active space does not exist', async () => {
      prisma.space.findFirst.mockResolvedValue(null);

      await expect(
        service.findOne(999),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('update', () => {
    it('updates an existing space', async () => {
      prisma.space.findUnique.mockResolvedValue({
        id: 1,
        name: 'Study Room A',
      });

      const updatedSpace = {
        id: 1,
        name: 'Study Room B',
      };

      prisma.space.update.mockResolvedValue(updatedSpace);

      const result = await service.update(1, {
        name: 'Study Room B',
      });

      expect(result).toEqual(updatedSpace);
      expect(prisma.space.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { name: 'Study Room B' },
      });
    });
  });

  describe('deactivate', () => {
    it('marks an existing space as inactive', async () => {
      prisma.space.findUnique.mockResolvedValue({
        id: 1,
        name: 'Study Room A',
        isActive: true,
      });

      prisma.space.update.mockResolvedValue({
        id: 1,
        isActive: false,
      });

      const result = await service.deactivate(1);

      expect(result.isActive).toBe(false);
      expect(prisma.space.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { isActive: false },
      });
    });
  });
});
