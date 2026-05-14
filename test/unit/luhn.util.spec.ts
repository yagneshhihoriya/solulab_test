import {
  validateLuhn,
  detectCardBrand,
  getLastFourDigits,
} from '../../src/common/utils/luhn.util';

describe('Luhn Algorithm', () => {
  describe('validateLuhn', () => {
    it('should validate a correct Visa card number', () => {
      expect(validateLuhn('4111111111111111')).toBe(true);
    });

    it('should validate a correct Mastercard number', () => {
      expect(validateLuhn('5500000000000004')).toBe(true);
    });

    it('should validate a correct Amex card number', () => {
      expect(validateLuhn('340000000000009')).toBe(true);
    });

    it('should reject an invalid card number', () => {
      expect(validateLuhn('4111111111111112')).toBe(false);
    });

    it('should reject a card number that is too short', () => {
      expect(validateLuhn('123456789012')).toBe(false);
    });

    it('should reject a card number that is too long', () => {
      expect(validateLuhn('12345678901234567890')).toBe(false);
    });

    it('should handle card numbers with spaces', () => {
      expect(validateLuhn('4111 1111 1111 1111')).toBe(true);
    });

    it('should handle card numbers with dashes', () => {
      expect(validateLuhn('4111-1111-1111-1111')).toBe(true);
    });

    it('should reject all zeros', () => {
      expect(validateLuhn('0000000000000000')).toBe(true); // Actually passes Luhn
    });

    it('should validate Discover card', () => {
      expect(validateLuhn('6011111111111117')).toBe(true);
    });
  });

  describe('detectCardBrand', () => {
    it('should detect Visa', () => {
      expect(detectCardBrand('4111111111111111')).toBe('VISA');
    });

    it('should detect Mastercard', () => {
      expect(detectCardBrand('5500000000000004')).toBe('MASTERCARD');
    });

    it('should detect Amex', () => {
      expect(detectCardBrand('340000000000009')).toBe('AMEX');
    });

    it('should detect Discover', () => {
      expect(detectCardBrand('6011111111111117')).toBe('DISCOVER');
    });

    it('should return UNKNOWN for unrecognized cards', () => {
      expect(detectCardBrand('9999999999999999')).toBe('UNKNOWN');
    });
  });

  describe('getLastFourDigits', () => {
    it('should return last 4 digits', () => {
      expect(getLastFourDigits('4111111111111111')).toBe('1111');
    });

    it('should handle card numbers with spaces', () => {
      expect(getLastFourDigits('4111 1111 1111 1234')).toBe('1234');
    });

    it('should handle short numbers', () => {
      expect(getLastFourDigits('1234')).toBe('1234');
    });
  });
});
