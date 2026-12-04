import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSpaceDto } from './dto/create-space.dto';
import { UpdateSpaceDto } from './dto/update-space.dto';
import { Prisma } from '../../generated/prisma/client';

@Injectable()
export class SpacesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateSpaceDto) {
    try {
      return await this.prisma.space.create({
        data: {
          name: dto.name,
          description: dto.description,
          capacity: dto.capacity ?? 1,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('A space with this name already exists');
      }
      throw error;
    }
  }

  async findAll() {
    return this.prisma.space.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: number) {
    const space = await this.prisma.space.findFirst({
      where: { id, isActive: true },
    });

    if (!space) {
      throw new NotFoundException('Active space not found');
    }

    return space;
  }

  async update(id: number, dto: UpdateSpaceDto) {
    const space = await this.prisma.space.findUnique({
      where: { id },
    });

    if (!space) {
      throw new NotFoundException('Space not found');
    }

    try {
      return await this.prisma.space.update({
        where: { id },
        data: dto,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('A space with this name already exists');
      }
      throw error;
    }
  }

  async deactivate(id: number) {
    const space = await this.prisma.space.findUnique({
      where: { id },
    });

    if (!space) {
      throw new NotFoundException('Space not found');
    }

    return this.prisma.space.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
