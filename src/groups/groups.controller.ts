import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { GroupsService } from './groups.service';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import { QueryGroupsDto } from './dto/query-groups.dto';
import { AddStudentToGroupDto } from './dto/add-student.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { Public } from '../common/decorators/public.decorator';
import { PaymentsService } from '../payments/payments.service';
import { AttendanceService } from '../attendance/attendance.service';
import { QueryPaymentsDto } from '../payments/dto/query-payments.dto';

@ApiTags('Groups')
@ApiBearerAuth('access-token')
@Controller('groups')
export class GroupsController {
  constructor(
    private readonly groupsService: GroupsService,
    private readonly paymentsService: PaymentsService,
    private readonly attendanceService: AttendanceService,
  ) {}

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Post()
  @ApiOperation({ summary: 'Create a group' })
  create(@Body() dto: CreateGroupDto) {
    return this.groupsService.create(dto);
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'List group cards (search, filter by direction/teacher)' })
  findAll(@Query() query: QueryGroupsDto) {
    return this.groupsService.findAll(query);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get group detail with students & statistics' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.groupsService.findOne(id);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Patch(':id')
  @ApiOperation({ summary: 'Update a group' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateGroupDto) {
    return this.groupsService.update(id, dto);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a group' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.groupsService.remove(id);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Post(':groupId/students')
  @ApiOperation({ summary: 'Add a student to a group (no duplicate active membership)' })
  addStudent(
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Body() dto: AddStudentToGroupDto,
  ) {
    return this.groupsService.addStudent(groupId, dto.studentId);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Delete(':groupId/students/:studentId')
  @ApiOperation({ summary: 'Remove a student from a group' })
  removeStudent(
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Param('studentId', ParseUUIDPipe) studentId: string,
  ) {
    return this.groupsService.removeStudent(groupId, studentId);
  }

  @Public()
  @Get(':groupId/students')
  @ApiOperation({ summary: 'List active students of a group' })
  getGroupStudents(@Param('groupId', ParseUUIDPipe) groupId: string) {
    return this.groupsService.getGroupStudents(groupId);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Get(':groupId/payments')
  @ApiOperation({ summary: 'List payments for a group' })
  getGroupPayments(
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Query() query: QueryPaymentsDto,
  ) {
    return this.paymentsService.findByGroup(groupId, query);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Get(':groupId/attendance')
  @ApiOperation({ summary: "Get a group's attendance records, optionally filtered by ?date=" })
  getGroupAttendance(
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Query('date') date?: string,
  ) {
    return this.attendanceService.findByGroup(groupId, date);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Get(':groupId/attendance/statistics')
  @ApiOperation({ summary: "Get a group's attendance statistics" })
  getGroupAttendanceStatistics(@Param('groupId', ParseUUIDPipe) groupId: string) {
    return this.attendanceService.getGroupStatistics(groupId);
  }
}
