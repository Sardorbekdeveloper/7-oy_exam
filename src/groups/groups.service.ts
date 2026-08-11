import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import { QueryGroupsDto } from './dto/query-groups.dto';
import { resolvePagination, buildMeta } from '../common/utils/pagination.util';
import { GroupStudentStatus, PaymentStatus } from '@prisma/client';

const ALLOWED_SORT_FIELDS = ['createdAt', 'name', 'startTime'];

@Injectable()
export class GroupsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateGroupDto) {
    return this.prisma.group.create({
      data: dto,
      include: { direction: true, teacher: true },
    });
  }

  async findAll(query: QueryGroupsDto) {
    const pagination = resolvePagination(query, ALLOWED_SORT_FIELDS);
    const where: any = {};
    if (query.directionId) where.directionId = query.directionId;
    if (query.teacherId) where.teacherId = query.teacherId;
    if (query.search) where.name = { contains: query.search, mode: 'insensitive' };

    const [groups, total] = await Promise.all([
      this.prisma.group.findMany({
        where,
        skip: pagination.skip,
        take: pagination.take,
        orderBy: pagination.orderBy,
        include: {
          direction: true,
          teacher: true,
          studentLinks: { where: { status: GroupStudentStatus.ACTIVE } },
        },
      }),
      this.prisma.group.count({ where: { ...where, deletedAt: null } }),
    ]);

    const items = await Promise.all(groups.map((g) => this.toCard(g)));

    return { items, meta: buildMeta(pagination.page, pagination.limit, total) };
  }

  async findOne(id: string) {
    const group = await this.prisma.group.findFirst({
      where: { id },
      include: {
        direction: true,
        teacher: true,
        studentLinks: {
          where: { status: GroupStudentStatus.ACTIVE },
          include: { student: true },
        },
      },
    });
    if (!group) throw new NotFoundException('Group not found');

    const studentIds = group.studentLinks.map((l) => l.studentId);

    const [paidStudentIds, attendanceStats] = await Promise.all([
      this.getPaidStudentIds(group.id, studentIds),
      this.getAttendanceStats(group.id),
    ]);

    return {
      id: group.id,
      name: group.name,
      direction: group.direction,
      teacher: group.teacher,
      lessonDays: group.lessonDays,
      startTime: group.startTime,
      endTime: group.endTime,
      photoUrl: group.photoUrl,
      students: group.studentLinks.map((l) => l.student),
      studentCount: studentIds.length,
      paidStudentCount: paidStudentIds.size,
      attendanceStatistics: attendanceStats,
      createdAt: group.createdAt,
      updatedAt: group.updatedAt,
    };
  }

  async update(id: string, dto: UpdateGroupDto) {
    await this.ensureExists(id);
    return this.prisma.group.update({
      where: { id },
      data: dto,
      include: { direction: true, teacher: true },
    });
  }

  async remove(id: string) {
    await this.ensureExists(id);
    await this.prisma.group.delete({ where: { id } });
    return { deleted: true };
  }

  // ---------------- GroupStudent membership ----------------

  async addStudent(groupId: string, studentId: string) {
    await this.ensureExists(groupId);
    const student = await this.prisma.student.findFirst({ where: { id: studentId } });
    if (!student) throw new NotFoundException('Student not found');

    return this.prisma.$transaction(async (tx) => {
      const activeMembership = await tx.groupStudent.findFirst({
        where: { groupId, studentId, status: GroupStudentStatus.ACTIVE },
      });
      if (activeMembership) {
        throw new BadRequestException('Student is already an active member of this group');
      }
      return tx.groupStudent.create({
        data: { groupId, studentId, status: GroupStudentStatus.ACTIVE },
        include: { student: true },
      });
    });
  }

  async removeStudent(groupId: string, studentId: string) {
    const membership = await this.prisma.groupStudent.findFirst({
      where: { groupId, studentId, status: GroupStudentStatus.ACTIVE },
    });
    if (!membership) {
      throw new NotFoundException('Active membership not found for this student in this group');
    }
    await this.prisma.groupStudent.update({
      where: { id: membership.id },
      data: { status: GroupStudentStatus.LEFT, leftAt: new Date() },
    });
    return { removed: true };
  }

  async getGroupStudents(groupId: string) {
    await this.ensureExists(groupId);
    const links = await this.prisma.groupStudent.findMany({
      where: { groupId, status: GroupStudentStatus.ACTIVE },
      include: { student: true },
      orderBy: { joinedAt: 'asc' },
    });
    return links.map((l) => ({ ...l.student, joinedAt: l.joinedAt }));
  }

  async getStudentGroups(studentId: string) {
    const links = await this.prisma.groupStudent.findMany({
      where: { studentId },
      include: { group: { include: { direction: true, teacher: true } } },
      orderBy: { joinedAt: 'desc' },
    });
    return links.map((l) => ({
      ...l.group,
      membershipStatus: l.status,
      joinedAt: l.joinedAt,
      leftAt: l.leftAt,
    }));
  }

  // ---------------- helpers ----------------

  private async ensureExists(id: string) {
    const group = await this.prisma.group.findFirst({ where: { id } });
    if (!group) throw new NotFoundException('Group not found');
    return group;
  }

  private async getPaidStudentIds(groupId: string, studentIds: string[]): Promise<Set<string>> {
    if (studentIds.length === 0) return new Set();
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const payments = await this.prisma.payment.findMany({
      where: {
        groupId,
        studentId: { in: studentIds },
        status: PaymentStatus.PAID,
        paymentDate: { gte: monthStart, lt: monthEnd },
      },
      select: { studentId: true },
    });
    return new Set(payments.map((p) => p.studentId));
  }

  private async getAttendanceStats(groupId: string) {
    const [total, present, absent] = await Promise.all([
      this.prisma.attendance.count({ where: { groupId } }),
      this.prisma.attendance.count({ where: { groupId, status: 'PRESENT' } }),
      this.prisma.attendance.count({ where: { groupId, status: 'ABSENT' } }),
    ]);
    return {
      totalRecords: total,
      presentCount: present,
      absentCount: absent,
      attendancePercentage: total > 0 ? Math.round((present / total) * 10000) / 100 : 0,
    };
  }

  private async toCard(group: any) {
    const studentIds = group.studentLinks.map((l: any) => l.studentId);
    const paidStudentIds = await this.getPaidStudentIds(group.id, studentIds);
    return {
      id: group.id,
      name: group.name,
      direction: { id: group.direction.id, name: group.direction.name },
      teacher: {
        id: group.teacher.id,
        fullName: group.teacher.fullName,
        phone: group.teacher.phone,
        photoUrl: group.teacher.photoUrl,
      },
      lessonDays: group.lessonDays,
      startTime: group.startTime,
      endTime: group.endTime,
      photoUrl: group.photoUrl,
      studentCount: studentIds.length,
      paidStudentCount: paidStudentIds.size,
    };
  }
}
