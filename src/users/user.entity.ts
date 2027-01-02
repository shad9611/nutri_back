import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ProfessionalLicenseStatus, UserRole } from './user.enums';
import { Patients } from '../patients/patient.entity';

@Entity({ name: 'users' })
@Index('IDX_users_role', ['role'])
@Index('IDX_users_professional_license', ['professionalLicense'])
@Index('IDX_users_status_created_at', ['status', 'createdAt'])
@Index('IDX_users_license_review', ['role', 'professionalLicenseStatus', 'createdAt'])
export class User {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    unsigned: true,
  })
  id!: number;

  @Column({
    type: 'varchar',
    length: 150,
  })
  name!: string;

  @Column({
    type: 'varchar',
    length: 254,
    unique: true,
  })
  email!: string;

  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 255,
  })
  passwordHash!: string;

  @Column({
    type: 'enum',
    enum: UserRole,
  })
  role!: UserRole;

  @Column({
    name: 'professional_license',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  professionalLicense!: string | null;

  @Column({
    name: 'professional_license_status',
    type: 'enum',
    enum: ProfessionalLicenseStatus,
    nullable: true,
  })
  professionalLicenseStatus!: ProfessionalLicenseStatus | null;

  @Column({
    type: 'varchar',
    length: 30,
    nullable: true,
  })
  phone!: string | null;

  @Column({
    type: 'varchar',
    length: 120,
    nullable: true,
  })
  specialty!: string | null;

  @Column({
    name: 'avatar_key',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  avatarKey!: string | null;

  @Column({
    type: 'boolean',
    default: true,
  })
  status!: boolean;

  @CreateDateColumn({
    name: 'created_at',
    type: 'datetime',
    precision: 6,
  })
  createdAt!: Date;

  @UpdateDateColumn({
    name: 'updated_at',
    type: 'datetime',
    precision: 6,
  })
  updatedAt!: Date;

  @OneToMany(() => Patients, (patient) => patient.nutritionist)
  patients!: Patients[];

  @Column({
    name: 'license_review_note',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  licenseReviewNote!: string | null;

  @Column({
    name: 'license_reviewed_at',
    type: 'datetime',
    precision: 6,
    nullable: true,
  })
  licenseReviewedAt!: Date | null;

  @Column({
    name: 'license_reviewed_by',
    type: 'int',
    unsigned: true,
    nullable: true,
  })
  licenseReviewedBy!: number | null;

  @DeleteDateColumn({
    name: 'deleted_at',
    type: 'datetime',
    precision: 6,
    nullable: true,
  })
  deletedAt!: Date | null;
}
