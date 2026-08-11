import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class AddStudentToGroupDto {
  @ApiProperty()
  @IsUUID()
  studentId: string;
}
