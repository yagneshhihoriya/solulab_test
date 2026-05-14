import {
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  Length,
  IsOptional,
  MaxLength,
} from 'class-validator';

export class CreatePaymentDto {
  @IsString()
  @IsNotEmpty({ message: 'Card token is required' })
  cardToken!: string;

  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'Amount must be a number with at most 2 decimal places' },
  )
  @IsPositive({ message: 'Amount must be a positive number' })
  amount!: number;

  @IsString()
  @Length(3, 3, { message: 'Currency must be a 3-letter ISO code' })
  currency!: string;

  @IsString()
  @IsOptional()
  @MaxLength(500, { message: 'Description must be at most 500 characters' })
  description?: string;

  @IsString()
  @IsNotEmpty({ message: 'Idempotency key is required' })
  idempotencyKey!: string;
}
