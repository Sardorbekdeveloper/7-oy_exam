import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { CreateTeacherDto } from './dto/create-teacher.dto';
import { UpdateTeacherDto } from './dto/update-teacher.dto';
import { QueryTeachersDto } from './dto/query-teachers.dto';
import { resolvePagination, buildMeta } from '../common/utils/pagination.util';

const ALLOWED_SORT_FIELDS = ['createdAt', 'fullName'];

@Injectable()
export class TeachersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
  ) {}

  async create(dto: CreateTeacherDto) {
    const existing = await this.prisma.teacher.findFirst({
      where: { phone: dto.phone, deletedAt: null },
    });
    if (existing) throw new ConflictException('Teacher with this phone already exists');
    return this.prisma.teacher.create({ data: dto });
  }

  async findAll(query: QueryTeachersDto) {
    const pagination = resolvePagination(query, ALLOWED_SORT_FIELDS);
    const where: any = {};
    if (query.search) {
      where.OR = [
        { fullName: { contains: query.search, mode: 'insensitive' } },
        { phone: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.teacher.findMany({
        where,
        skip: pagination.skip,
        take: pagination.take,
        orderBy: pagination.orderBy,
      }),
      this.prisma.teacher.count({ where: { ...where, deletedAt: null } }),
    ]);

    return { items, meta: buildMeta(pagination.page, pagination.limit, total) };
  }

  async findOne(id: string) {
    const teacher = await this.prisma.teacher.findFirst({
      where: { id },
      include: { groups: { where: { deletedAt: null } } },
    });
    if (!teacher) throw new NotFoundException('Teacher not found');
    return teacher;
  }

  async update(id: string, dto: UpdateTeacherDto) {
    await this.findOne(id);
    return this.prisma.teacher.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.teacher.delete({ where: { id } });
    return { deleted: true };
  }

  async uploadPhoto(id: string, file: Express.Multer.File) {
    const teacher = await this.findOne(id);
    if (teacher.photoUrl) {
      await this.storageService.deleteImage(teacher.photoUrl).catch(() => undefined);
    }
    const photoUrl = await this.storageService.uploadImage(file, 'teachers');
    return this.prisma.teacher.update({ where: { id }, data: { photoUrl } });
  }
}
