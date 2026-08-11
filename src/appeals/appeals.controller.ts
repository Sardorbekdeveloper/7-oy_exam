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
import { AppealsService } from './appeals.service';
import { CreateAppealDto } from './dto/create-appeal.dto';
import { UpdateAppealDto } from './dto/update-appeal.dto';
import { QueryAppealsDto } from './dto/query-appeals.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';
import { Public } from '../common/decorators/public.decorator';

@ApiTags('Appeals')
@Controller('appeals')
export class AppealsController {
  constructor(private readonly appealsService: AppealsService) {}

  @Public()
  @Post()
  @ApiOperation({ summary: 'Submit a new appeal (public — e.g. from a landing page form)' })
  create(@Body() dto: CreateAppealDto) {
    return this.appealsService.create(dto);
  }

  @ApiBearerAuth('access-token')
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Get('today')
  @ApiOperation({ summary: "Get today's appeals" })
  findToday() {
    return this.appealsService.findToday();
  }

  @ApiBearerAuth('access-token')
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Get()
  @ApiOperation({ summary: 'List appeals (filter by status/date/range, search)' })
  findAll(@Query() query: QueryAppealsDto) {
    return this.appealsService.findAll(query);
  }

  @ApiBearerAuth('access-token')
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Get(':id')
  @ApiOperation({ summary: 'Get an appeal by id' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.appealsService.findOne(id);
  }

  @ApiBearerAuth('access-token')
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Patch(':id')
  @ApiOperation({ summary: 'Update an appeal (e.g. change status)' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateAppealDto) {
    return this.appealsService.update(id, dto);
  }

  @ApiBearerAuth('access-token')
  @Roles(Role.ADMIN, Role.SUPERADMIN)
  @Delete(':id')
  @ApiOperation({ summary: 'Delete an appeal' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.appealsService.remove(id);
  }
}
