import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { AttendanceStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { DashboardService } from '../dashboard/dashboard.service';
import { StudentsService } from '../students/students.service';
import { GroupsService } from '../groups/groups.service';
import { AttendanceService } from '../attendance/attendance.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import {
  CreateGroupInput,
  CreateStudentInput,
  DashboardStatisticsType,
  GroupType,
  MarkAttendanceInput,
  StudentType,
  UpdateGroupInput,
  UpdateStudentInput,
} from './graphql.types';

@Resolver()
@UseGuards(JwtAuthGuard, RolesGuard)
export class AppResolver {
  constructor(
    private readonly prisma: PrismaService,
    private readonly dashboardService: DashboardService,
    private readonly studentsService: StudentsService,
    private readonly groupsService: GroupsService,
    private readonly attendanceService: AttendanceService,
  ) {}

  // ------------------- Queries -------------------

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Query(() => DashboardStatisticsType)
  async dashboardStatistics() {
    return this.dashboardService.overview();
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Query(() => [StudentType])
  async students() {
    const result = await this.studentsService.findAll({ page: 1, limit: 100 } as any);
    return result.items;
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Query(() => StudentType, { nullable: true })
  async student(@Args('id') id: string) {
    return this.studentsService.findOne(id);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Query(() => [GroupType])
  async groups() {
    const result = await this.groupsService.findAll({ page: 1, limit: 100 } as any);
    return result.items;
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Query(() => GroupType, { nullable: true })
  async group(@Args('id') id: string) {
    return this.groupsService.findOne(id);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Query(() => String)
  async attendanceStatistics(@Args('groupId') groupId: string) {
    const stats = await this.attendanceService.getGroupStatistics(groupId);
    return JSON.stringify(stats);
  }

  // ------------------- Mutations -------------------

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Mutation(() => StudentType)
  async createStudent(@Args('input') input: CreateStudentInput) {
    return this.studentsService.create(input as any);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Mutation(() => StudentType)
  async updateStudent(@Args('id') id: string, @Args('input') input: UpdateStudentInput) {
    return this.studentsService.update(id, input as any);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Mutation(() => GroupType)
  async createGroup(@Args('input') input: CreateGroupInput) {
    return this.groupsService.create(input as any);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Mutation(() => GroupType)
  async updateGroup(@Args('id') id: string, @Args('input') input: UpdateGroupInput) {
    return this.groupsService.update(id, input as any);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Mutation(() => Boolean)
  async markAttendance(@Args('input') input: MarkAttendanceInput) {
    await this.attendanceService.create(
      {
        groupId: input.groupId,
        studentId: input.studentId,
        date: input.date,
        status: input.status as AttendanceStatus,
      },
      undefined,
    );
    return true;
  }
}
