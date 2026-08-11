import { Injectable, NotFoundException } from '@nestjs/common';
import { AppealStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAppealDto } from './dto/create-appeal.dto';
import { UpdateAppealDto } from './dto/update-appeal.dto';
import { QueryAppealsDto } from './dto/query-appeals.dto';
import { resolvePagination, buildMeta } from '../common/utils/pagination.util';

const ALLOWED_SORT_FIELDS = ['createdAt', 'fullName', 'status'];

@Injectable()
export class AppealsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateAppealDto) {
    return this.prisma.appeal.create({
      data: { ...dto, status: AppealStatus.NEW },
    });
  }

  async findAll(query: QueryAppealsDto) {
    const pagination = resolvePagination(query, ALLOWED_SORT_FIELDS);
    const where: any = {};
    if (query.status) where.status = query.status;
    if (query.search) {
      where.OR = [
        { fullName: { contains: query.search, mode: 'insensitive' } },
        { phone: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.date) {
      const start = new Date(query.date);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      where.createdAt = { gte: start, lt: end };
    } else if (query.from || query.to) {
      where.createdAt = {};
      if (query.from) where.createdAt.gte = new Date(query.from);
      if (query.to) {
        const end = new Date(query.to);
        end.setDate(end.getDate() + 1);
        where.createdAt.lt = end;
      }
    }

    const [items, total] = await Promise.all([
      this.prisma.appeal.findMany({
        where,
        skip: pagination.skip,
        take: pagination.take,
        orderBy: pagination.orderBy,
      }),
      this.prisma.appeal.count({ where }),
    ]);

    return { items, meta: buildMeta(pagination.page, pagination.limit, total) };
  }

  async findToday() {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    return this.prisma.appeal.findMany({
      where: { createdAt: { gte: start, lt: end } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const appeal = await this.prisma.appeal.findFirst({ where: { id } });
    if (!appeal) throw new NotFoundException('Appeal not found');
    return appeal;
  }

  async update(id: string, dto: UpdateAppealDto) {
    await this.findOne(id);
    return this.prisma.appeal.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.appeal.delete({ where: { id } });
    return { deleted: true };
  }
}
