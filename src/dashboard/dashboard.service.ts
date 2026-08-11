import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AppealStatus, GroupStudentStatus } from '@prisma/client';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async overview() {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    const [totalStudents, totalTeachers, newStudentsThisMonth, totalGroups] = await Promise.all([
      this.prisma.student.count(),
      this.prisma.teacher.count(),
      this.prisma.student.count({ where: { createdAt: { gte: monthStart, lt: monthEnd } } }),
      this.prisma.group.count(),
    ]);

    return {
      totalStudents,
      totalTeachers,
      newStudentsThisMonth,
      totalGroups,
    };
  }

  async statistics() {
    const [totalPayments, totalAppeals, activeGroupMemberships, pendingAppeals] =
      await Promise.all([
        this.prisma.payment.aggregate({ _sum: { amount: true }, where: { status: 'PAID' } }),
        this.prisma.appeal.count(),
        this.prisma.groupStudent.count({ where: { status: GroupStudentStatus.ACTIVE } }),
        this.prisma.appeal.count({ where: { status: AppealStatus.NEW } }),
      ]);

    return {
      totalRevenue: totalPayments._sum.amount ?? 0,
      totalAppeals,
      activeGroupMemberships,
      pendingAppeals,
    };
  }

  async monthlyStatistics(year?: number) {
    const targetYear = year ?? new Date().getFullYear();
    const months = Array.from({ length: 12 }, (_, i) => i);

    const result = await Promise.all(
      months.map(async (monthIndex) => {
        const start = new Date(targetYear, monthIndex, 1);
        const end = new Date(targetYear, monthIndex + 1, 1);

        const [studentCount, appealCount] = await Promise.all([
          this.prisma.student.count({ where: { createdAt: { gte: start, lt: end } } }),
          this.prisma.appeal.count({ where: { createdAt: { gte: start, lt: end } } }),
        ]);

        return {
          month: monthIndex + 1,
          year: targetYear,
          totalStudents: studentCount,
          totalAppeals: appealCount,
        };
      }),
    );

    return result;
  }

  async studentStatistics() {
    const [totalStudents, byDirection, genderBreakdown] = await Promise.all([
      this.prisma.student.count(),
      this.prisma.student.groupBy({
        by: ['directionId'],
        _count: { _all: true },
      }),
      this.prisma.student.groupBy({
        by: ['gender'],
        _count: { _all: true },
      }),
    ]);

    const directions = await this.prisma.direction.findMany();
    const directionMap = new Map(directions.map((d) => [d.id, d.name]));

    return {
      totalStudents,
      byDirection: byDirection.map((row) => ({
        directionId: row.directionId,
        directionName: row.directionId ? directionMap.get(row.directionId) ?? 'Unknown' : 'N/A',
        count: row._count._all,
      })),
      byGender: genderBreakdown.map((row) => ({
        gender: row.gender ?? 'UNKNOWN',
        count: row._count._all,
      })),
    };
  }

  async appealStatistics() {
    const [total, byStatus] = await Promise.all([
      this.prisma.appeal.count(),
      this.prisma.appeal.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
    ]);

    return {
      total,
      byStatus: byStatus.map((row) => ({ status: row.status, count: row._count._all })),
    };
  }
}
