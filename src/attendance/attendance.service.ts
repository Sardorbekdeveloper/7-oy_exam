import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { AttendanceStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { UpdateAttendanceDto } from './dto/update-attendance.dto';
import { BulkAttendanceDto } from './dto/bulk-attendance.dto';
import { QueryAttendanceDto } from './dto/query-attendance.dto';
import { resolvePagination, buildMeta } from '../common/utils/pagination.util';

const ALLOWED_SORT_FIELDS = ['createdAt', 'date'];

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateAttendanceDto, markedById?: string) {
    const existing = await this.prisma.attendance.findUnique({
      where: {
        groupId_studentId_date: {
          groupId: dto.groupId,
          studentId: dto.studentId,
          date: new Date(dto.date),
        },
      },
    });
    if (existing) {
      throw new ConflictException('Attendance for this student/group/date already exists');
    }

    return this.prisma.attendance.create({
      data: {
        groupId: dto.groupId,
        studentId: dto.studentId,
        date: new Date(dto.date),
        status: dto.status,
        markedById,
      },
    });
  }

  async bulkCreate(dto: BulkAttendanceDto, markedById?: string) {
    const date = new Date(dto.date);

    return this.prisma.$transaction(
      dto.records.map((record) =>
        this.prisma.attendance.upsert({
          where: {
            groupId_studentId_date: {
              groupId: dto.groupId,
              studentId: record.studentId,
              date,
            },
          },
          update: { status: record.status, markedById },
          create: {
            groupId: dto.groupId,
            studentId: record.studentId,
            date,
            status: record.status,
            markedById,
          },
        }),
      ),
    );
  }

  async findAll(query: QueryAttendanceDto) {
    const pagination = resolvePagination(query, ALLOWED_SORT_FIELDS, 'date');
    const where = this.buildWhere(query);

    const [items, total] = await Promise.all([
      this.prisma.attendance.findMany({
        where,
        skip: pagination.skip,
        take: pagination.take,
        orderBy: pagination.orderBy,
        include: { student: true, group: true },
      }),
      this.prisma.attendance.count({ where }),
    ]);

    return { items, meta: buildMeta(pagination.page, pagination.limit, total) };
  }

  async findOne(id: string) {
    const attendance = await this.prisma.attendance.findFirst({
      where: { id },
      include: { student: true, group: true },
    });
    if (!attendance) throw new NotFoundException('Attendance record not found');
    return attendance;
  }

  async update(id: string, dto: UpdateAttendanceDto) {
    await this.findOne(id);
    return this.prisma.attendance.update({ where: { id }, data: { status: dto.status } });
  }

  async findByGroup(groupId: string, date?: string) {
    const where: any = { groupId };
    if (date) where.date = new Date(date);

    const records = await this.prisma.attendance.findMany({
      where,
      include: { student: true },
      orderBy: [{ date: 'desc' }, { student: { fullName: 'asc' } }],
    });

    return records.map((r) => ({
      studentId: r.studentId,
      studentName: r.student.fullName,
      status: r.status,
      date: r.date,
    }));
  }

  async findByStudent(studentId: string) {
    return this.prisma.attendance.findMany({
      where: { studentId },
      include: { group: true },
      orderBy: { date: 'desc' },
    });
  }

  async getGroupStatistics(groupId: string) {
    return this.computeStats({ groupId });
  }

  async getStudentStatistics(studentId: string) {
    return this.computeStats({ studentId });
  }

  async getMonthlyStatistics(month: number, year: number) {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);
    return this.computeStats({ date: { gte: start, lt: end } });
  }

  private async computeStats(where: any) {
    const [total, present, absent, late, excused] = await Promise.all([
      this.prisma.attendance.count({ where }),
      this.prisma.attendance.count({ where: { ...where, status: AttendanceStatus.PRESENT } }),
      this.prisma.attendance.count({ where: { ...where, status: AttendanceStatus.ABSENT } }),
      this.prisma.attendance.count({ where: { ...where, status: AttendanceStatus.LATE } }),
      this.prisma.attendance.count({ where: { ...where, status: AttendanceStatus.EXCUSED } }),
    ]);

    return {
      totalLessons: total,
      presentCount: present,
      absentCount: absent,
      lateCount: late,
      excusedCount: excused,
      attendancePercentage: total > 0 ? Math.round((present / total) * 10000) / 100 : 0,
    };
  }

  private buildWhere(query: QueryAttendanceDto) {
    const where: any = {};
    if (query.groupId) where.groupId = query.groupId;
    if (query.studentId) where.studentId = query.studentId;
    if (query.status) where.status = query.status;
    if (query.date) where.date = new Date(query.date);
    if (query.month && query.year) {
      where.date = {
        gte: new Date(query.year, query.month - 1, 1),
        lt: new Date(query.year, query.month, 1),
      };
    }
    return where;
  }
}
