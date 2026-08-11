import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums/role.enum';

@ApiTags('Dashboard')
@ApiBearerAuth('access-token')
@Roles(Role.ADMIN, Role.SUPERADMIN)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Top-level statistic cards: students, teachers, new students, groups' })
  overview() {
    return this.dashboardService.overview();
  }

  @Get('statistics')
  @ApiOperation({ summary: 'General statistics: revenue, appeals, active memberships' })
  statistics() {
    return this.dashboardService.statistics();
  }

  @Get('monthly-statistics')
  @ApiOperation({ summary: 'Monthly chart data: students & appeals per month for a year' })
  monthlyStatistics(@Query('year') year?: string) {
    return this.dashboardService.monthlyStatistics(year ? Number(year) : undefined);
  }

  @Get('student-statistics')
  @ApiOperation({ summary: 'Student breakdown by direction and gender' })
  studentStatistics() {
    return this.dashboardService.studentStatistics();
  }

  @Get('appeal-statistics')
  @ApiOperation({ summary: 'Appeal breakdown by status' })
  appealStatistics() {
    return this.dashboardService.appealStatistics();
  }
}
