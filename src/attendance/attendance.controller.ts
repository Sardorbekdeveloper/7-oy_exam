import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AttendanceService } from './attendance.service';
import { CreateAttendanceDto } from './dto/create-attendance.dto';
import { UpdateAttendanceDto } from './dto/update-attendance.dto';
import { BulkAttendanceDto } from './dto/bulk-attendance.dto';
import { QueryAttendanceDto } from './dto/query-attendance.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';

@ApiTags('Attendance')
@ApiBearerAuth('access-token')
@Roles(Role.ADMIN, Role.SUPERADMIN)
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Get()
  @ApiOperation({ summary: 'List attendance records (filter by group/student/date/status/month/year)' })
  findAll(@Query() query: QueryAttendanceDto) {
    return this.attendanceService.findAll(query);
  }

  @Get('statistics')
  @ApiOperation({ summary: 'Get overall attendance statistics for a month/year' })
  getMonthlyStatistics(@Query('month') month: string, @Query('year') year: string) {
    const now = new Date();
    return this.attendanceService.getMonthlyStatistics(
      Number(month) || now.getMonth() + 1,
      Number(year) || now.getFullYear(),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an attendance record by id' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.attendanceService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Mark attendance for a single student' })
  create(@Body() dto: CreateAttendanceDto, @CurrentUser() user: AuthUser) {
    return this.attendanceService.create(dto, user.id);
  }

  @Post('bulk')
  @ApiOperation({ summary: 'Mark attendance for an entire group in one request' })
  bulkCreate(@Body() dto: BulkAttendanceDto, @CurrentUser() user: AuthUser) {
    return this.attendanceService.bulkCreate(dto, user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an attendance record status' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateAttendanceDto) {
    return this.attendanceService.update(id, dto);
  }
}
