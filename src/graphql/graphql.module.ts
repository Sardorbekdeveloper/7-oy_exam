import { Module } from '@nestjs/common';
import { AppResolver } from './graphql.resolver';
import { DashboardModule } from '../dashboard/dashboard.module';
import { StudentsModule } from '../students/students.module';
import { GroupsModule } from '../groups/groups.module';
import { AttendanceModule } from '../attendance/attendance.module';

@Module({
  imports: [DashboardModule, StudentsModule, GroupsModule, AttendanceModule],
  providers: [AppResolver],
})
export class AppGraphQLModule {}
