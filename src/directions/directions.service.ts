import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDirectionDto } from './dto/create-direction.dto';
import { UpdateDirectionDto } from './dto/update-direction.dto';
import { QueryDirectionsDto } from './dto/query-directions.dto';
import { resolvePagination, buildMeta } from '../common/utils/pagination.util';

const ALLOWED_SORT_FIELDS = ['createdAt', 'name'];

@Injectable()
export class DirectionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateDirectionDto) {
    const existing = await this.prisma.direction.findFirst({
      where: { name: dto.name, deletedAt: null },
    });
    if (existing) throw new ConflictException('Direction with this name already exists');
    return this.prisma.direction.create({ data: dto });
  }

  async findAll(query: QueryDirectionsDto) {
    const pagination = resolvePagination(query, ALLOWED_SORT_FIELDS);
    const where: any = {};
    if (query.search) {
      where.name = { contains: query.search, mode: 'insensitive' };
    }

    const [items, total] = await Promise.all([
      this.prisma.direction.findMany({
        where,
        skip: pagination.skip,
        take: pagination.take,
        orderBy: pagination.orderBy,
      }),
      this.prisma.direction.count({ where: { ...where, deletedAt: null } }),
    ]);

    return { items, meta: buildMeta(pagination.page, pagination.limit, total) };
  }

  async findOne(id: string) {
    const direction = await this.prisma.direction.findFirst({ where: { id } });
    if (!direction) throw new NotFoundException('Direction not found');
    return direction;
  }

  async update(id: string, dto: UpdateDirectionDto) {
    await this.findOne(id);
    return this.prisma.direction.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.direction.delete({ where: { id } }); // soft delete via middleware
    return { deleted: true };
  }
}
