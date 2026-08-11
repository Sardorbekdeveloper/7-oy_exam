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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { StudentsService } from './students.service';
import { CreateStudentDto } from './dto/create-student.dto';
import { UpdateStudentDto } from './dto/update-student.dto';
import { QueryStudentsDto } from './dto/query-students.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { GroupsService } from '../groups/groups.service';
import { PaymentsService } from '../payments/payments.service';
import { AttendanceService } from '../attendance/attendance.service';
import { QueryPaymentsDto } from '../payments/dto/query-payments.dto';

@ApiTags('Students')
@ApiBearerAuth('access-token')
@Controller('students')
export class StudentsController {
  constructor(
    private readonly studentsService: StudentsService,
    private readonly groupsService: GroupsService,
    private readonly paymentsService: PaymentsService,
    private readonly attendanceService: AttendanceService,
  ) {}

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Post()
  @ApiOperation({ summary: 'Create a student' })
  create(@Body() dto: CreateStudentDto) {
    return this.studentsService.create(dto);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Get()
  @ApiOperation({ summary: 'List students (search, filter by direction, paginate, sort)' })
  findAll(@Query() query: QueryStudentsDto) {
    return this.studentsService.findAll(query);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Get(':id')
  @ApiOperation({ summary: 'Get a student by id' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.studentsService.findOne(id);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Patch(':id')
  @ApiOperation({ summary: 'Update a student' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateStudentDto) {
    return this.studentsService.update(id, dto);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a student (history preserved)' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.studentsService.remove(id);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Post(':id/photo')
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a 3x4 student photo to Cloudflare R2' })
  @UseInterceptors(FileInterceptor('file'))
  uploadPhoto(@Param('id', ParseUUIDPipe) id: string, @UploadedFile() file: Express.Multer.File) {
    return this.studentsService.uploadPhoto(id, file);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Delete(':id/photo')
  @ApiOperation({ summary: 'Delete a student photo' })
  deletePhoto(@Param('id', ParseUUIDPipe) id: string) {
    return this.studentsService.deletePhoto(id);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Get(':studentId/groups')
  @ApiOperation({ summary: "Get all groups (past & present) a student belongs to" })
  getStudentGroups(@Param('studentId', ParseUUIDPipe) studentId: string) {
    return this.groupsService.getStudentGroups(studentId);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Get(':studentId/payments')
  @ApiOperation({ summary: 'Get payment history for a student' })
  getStudentPayments(
    @Param('studentId', ParseUUIDPipe) studentId: string,
    @Query() query: QueryPaymentsDto,
  ) {
    return this.paymentsService.findByStudent(studentId, query);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Get(':studentId/attendance')
  @ApiOperation({ summary: 'Get attendance history for a student' })
  getStudentAttendance(@Param('studentId', ParseUUIDPipe) studentId: string) {
    return this.attendanceService.findByStudent(studentId);
  }

  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Get(':studentId/attendance/statistics')
  @ApiOperation({ summary: 'Get attendance statistics for a student' })
  getStudentAttendanceStatistics(@Param('studentId', ParseUUIDPipe) studentId: string) {
    return this.attendanceService.getStudentStatistics(studentId);
  }
}
