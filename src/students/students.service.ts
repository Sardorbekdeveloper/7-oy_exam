import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';
import { QueryStudentsDto } from './dto/query-students.dto';
import { resolvePagination, buildMeta } from '../common/utils/pagination.util';

const ALLOWED_SORT_FIELDS = ['createdAt', 'fullName', 'phone'];

@Injectable()
export class StudentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
  ) {}

  async create(dto: CreateStudentDto) {
    return this.prisma.student.create({
      data: {
        fullName: dto.fullName,
        phone: dto.phone,
        directionId: dto.directionId,
        parentName: dto.parentName,
        parentPhone: dto.parentPhone,
        birthDate: dto.birthDate ? new Date(dto.birthDate) : undefined,
        gender: dto.gender,
      },
      include: { direction: true },
    });
  }

  async findAll(query: QueryStudentsDto) {
    const pagination = resolvePagination(query, ALLOWED_SORT_FIELDS);
    const where: any = {};
    if (query.directionId) where.directionId = query.directionId;
    if (query.search) {
      where.OR = [
        { fullName: { contains: query.search, mode: 'insensitive' } },
        { phone: { contains: query.search, mode: 'insensitive' } },
        { parentName: { contains: query.search, mode: 'insensitive' } },
        { parentPhone: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.student.findMany({
        where,
        skip: pagination.skip,
        take: pagination.take,
        orderBy: pagination.orderBy,
        include: { direction: true },
      }),
      this.prisma.student.count({ where: { ...where, deletedAt: null } }),
    ]);

    return {
      items: items.map((s, idx) => this.toListItem(s, pagination.skip + idx + 1)),
      meta: buildMeta(pagination.page, pagination.limit, total),
    };
  }

  async findOne(id: string) {
    const student = await this.prisma.student.findFirst({
      where: { id },
      include: { direction: true },
    });
    if (!student) throw new NotFoundException('Student not found');
    return student;
  }

  async update(id: string, dto: UpdateStudentDto) {
    await this.findOne(id);
    return this.prisma.student.update({
      where: { id },
      data: {
        ...dto,
        birthDate: dto.birthDate ? new Date(dto.birthDate) : undefined,
      },
      include: { direction: true },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    // Soft delete only — historical payments/attendance remain intact,
    // enforced by FK relations pointing at studentId (never cascaded).
    await this.prisma.student.delete({ where: { id } });
    return { deleted: true };
  }

  async uploadPhoto(id: string, file: Express.Multer.File) {
    const student = await this.findOne(id);
    if (student.photoUrl) {
      await this.storageService.deleteImage(student.photoUrl).catch(() => undefined);
    }
    const photoUrl = await this.storageService.uploadImage(file, 'students');
    return this.prisma.student.update({ where: { id }, data: { photoUrl } });
  }

  async deletePhoto(id: string) {
    const student = await this.findOne(id);
    if (student.photoUrl) {
      await this.storageService.deleteImage(student.photoUrl).catch(() => undefined);
    }
    return this.prisma.student.update({ where: { id }, data: { photoUrl: null } });
  }

  private toListItem(student: any, number: number) {
    return {
      number,
      id: student.id,
      fullName: student.fullName,
      phone: student.phone,
      direction: student.direction?.name ?? null,
      parentName: student.parentName,
      parentPhone: student.parentPhone,
      photoUrl: student.photoUrl,
      createdAt: student.createdAt,
    };
  }
}
