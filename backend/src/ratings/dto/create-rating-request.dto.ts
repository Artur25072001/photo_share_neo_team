import { IsInt, Max, Min } from 'class-validator';

export class CreateRatingRequestDto {
  /** Оцінка світлини: ціле число від 1 до 5 зірок. */
  @IsInt()
  @Min(1)
  @Max(5)
  value: number;
}