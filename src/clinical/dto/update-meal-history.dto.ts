import { PartialType } from '@nestjs/mapped-types';
import { CreateMealHistoryDto } from './create-meal-history.dto';

export class UpdateMealHistoryDto extends PartialType(CreateMealHistoryDto) {}
