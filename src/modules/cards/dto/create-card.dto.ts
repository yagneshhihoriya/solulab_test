import { IsNotEmpty, IsString, Length, Matches } from 'class-validator';

export class CreateCardDto {
  @IsString()
  @IsNotEmpty({ message: 'Card number is required' })
  @Matches(/^\d{13,19}$/, {
    message: 'Card number must be between 13 and 19 digits',
  })
  cardNumber!: string;

  @IsString()
  @IsNotEmpty({ message: 'Cardholder name is required' })
  cardholderName!: string;

  @IsString()
  @Length(2, 2, { message: 'Expiry month must be 2 digits (MM)' })
  @Matches(/^(0[1-9]|1[0-2])$/, {
    message: 'Expiry month must be between 01 and 12',
  })
  expiryMonth!: string;

  @IsString()
  @Length(4, 4, { message: 'Expiry year must be 4 digits (YYYY)' })
  @Matches(/^\d{4}$/, { message: 'Expiry year must be a 4-digit number' })
  expiryYear!: string;

  @IsString()
  @Matches(/^\d{3,4}$/, { message: 'CVV must be 3 or 4 digits' })
  cvv!: string;
}
