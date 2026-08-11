import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, Matches } from 'class-validator';

export class CreateGroupDto {
  @ApiProperty({ example: 'Informatika-1' })
  @IsString()
  name: string;

  @ApiProperty()
  @IsUUID()
  directionId: string;

  @ApiProperty()
  @IsUUID()
  teacherId: string;

  @ApiProperty({ example: 'DU-CHOR-JUMA' })
  @IsString()
  lessonDays: string;

  @ApiProperty({ example: '14:00' })
  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, { message: 'startTime must be in HH:mm format' })
  startTime: string;

  @ApiProperty({ example: '16:00' })
  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, { message: 'endTime must be in HH:mm format' })
  endTime: string;
}
