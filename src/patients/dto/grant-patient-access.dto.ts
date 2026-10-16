import { Type } from 'class-transformer';
import { IsIn, IsInt, Min } from 'class-validator';
import { PatientPermission } from '../patient-professional-access.entity';

export class GrantPatientAccessDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  professionalUserId!: number;

  @IsIn(['editor', 'reader'])
  permission!: Exclude<PatientPermission, 'owner'>;
}

export class TransferPatientOwnershipDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  professionalUserId!: number;
}
