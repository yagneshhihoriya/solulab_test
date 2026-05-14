import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CardsService } from '../../src/modules/cards/cards.service';
import { Card } from '../../src/modules/cards/entities/card.entity';

describe('CardsService', () => {
  let cardsService: CardsService;
  let mockRepository: any;

  const testEncryptionKey =
    '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

  const mockCard = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    userId: 'user-123',
    encryptedCardNumber: 'encrypted-data',
    cardNumberLastFour: '1111',
    cardholderName: 'John Doe',
    expiryMonth: '12',
    expiryYear: '2030',
    encryptedCvv: 'encrypted-cvv',
    cardBrand: 'VISA',
    token: 'tok_abc123',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    mockRepository = {
      create: jest.fn().mockReturnValue(mockCard),
      save: jest.fn().mockResolvedValue(mockCard),
      find: jest.fn().mockResolvedValue([mockCard]),
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CardsService,
        {
          provide: getRepositoryToken(Card),
          useValue: mockRepository,
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue(testEncryptionKey),
          },
        },
      ],
    }).compile();

    cardsService = module.get<CardsService>(CardsService);
  });

  describe('createCard', () => {
    it('should create a card with a valid Luhn number', async () => {
      const result = await cardsService.createCard('user-123', {
        cardNumber: '4111111111111111',
        cardholderName: 'John Doe',
        expiryMonth: '12',
        expiryYear: '2030',
        cvv: '123',
      });

      expect(result.cardNumberLastFour).toBe('1111');
      expect(result).not.toHaveProperty('encryptedCardNumber');
      expect(result).not.toHaveProperty('encryptedCvv');
      expect(mockRepository.save).toHaveBeenCalled();
    });

    it('should reject an invalid Luhn card number', async () => {
      await expect(
        cardsService.createCard('user-123', {
          cardNumber: '4111111111111112',
          cardholderName: 'John Doe',
          expiryMonth: '12',
          expiryYear: '2030',
          cvv: '123',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject an expired card', async () => {
      await expect(
        cardsService.createCard('user-123', {
          cardNumber: '4111111111111111',
          cardholderName: 'John Doe',
          expiryMonth: '01',
          expiryYear: '2020',
          cvv: '123',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getUserCards', () => {
    it('should return masked card data', async () => {
      const result = await cardsService.getUserCards('user-123');
      expect(result).toHaveLength(1);
      expect(result[0].cardNumberLastFour).toBe('1111');
    });
  });

  describe('deleteCard', () => {
    it('should soft-delete an existing card', async () => {
      mockRepository.findOne.mockResolvedValue({ ...mockCard });
      await cardsService.deleteCard('user-123', mockCard.id);
      expect(mockRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ isActive: false }),
      );
    });

    it('should throw NotFoundException for non-existent card', async () => {
      mockRepository.findOne.mockResolvedValue(null);
      await expect(
        cardsService.deleteCard('user-123', 'non-existent-id'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('findCardByToken', () => {
    it('should find a card by token for the correct user', async () => {
      mockRepository.findOne.mockResolvedValue(mockCard);
      const result = await cardsService.findCardByToken(
        'tok_abc123',
        'user-123',
      );
      expect(result).toBeDefined();
      expect(result?.token).toBe('tok_abc123');
    });

    it('should return null for wrong user', async () => {
      mockRepository.findOne.mockResolvedValue(null);
      const result = await cardsService.findCardByToken(
        'tok_abc123',
        'wrong-user',
      );
      expect(result).toBeNull();
    });
  });
});
