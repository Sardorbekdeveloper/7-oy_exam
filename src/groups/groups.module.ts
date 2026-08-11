import { Module } from '@nestjs/common';
import { GroupsService } from './groups.service';
import { GroupsController } from './groups.controller';
import { PaymentsModule } from '../payments/payments.module';
import { AttendanceModule } from '../attendance/attendance.module';

@Module({
  imports: [PaymentsModule, AttendanceModule],
  controllers: [GroupsController],
  providers: [GroupsService],
  exports: [GroupsService],
})
export class GroupsModule {}
