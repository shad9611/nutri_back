import { PartialType } from '@nestjs/mapped-types';
import { CreateDietMealDto } from './create-diet-meal.dto';

export class UpdateDietMealDto extends PartialType(CreateDietMealDto) {}
