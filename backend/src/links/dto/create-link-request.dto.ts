import { IsIn, IsString } from 'class-validator';
import {
  TRANSFORMATION_NAMES,
  type TransformationName,
} from '../../transformations/transformations.service.js';

export class CreateLinkRequestDto {
  /** Обрана трансформація: thumb, card або full. */
  @IsString()
  @IsIn([...TRANSFORMATION_NAMES])
  transformation: TransformationName;
}