import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { AppealStatus } from '@prisma/client';
import { CreateAppealDto } from './create-appeal.dto';

export class UpdateAppealDto extends PartialType(CreateAppealDto) {
  @ApiProperty({ enum: AppealStatus, required: false })
  @IsOptional()
  @IsEnum(AppealStatus)
  status?: AppealStatus;
}
