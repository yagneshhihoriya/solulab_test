import { encrypt, decrypt } from '../../src/common/utils/encryption.util';

describe('Encryption Utility', () => {
  // 32 bytes = 64 hex chars
  const testKey =
    '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  const differentKey =
    'fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210';

  describe('encrypt and decrypt roundtrip', () => {
    it('should encrypt and decrypt a card number correctly', () => {
      const cardNumber = '4111111111111111';
      const encrypted = encrypt(cardNumber, testKey);
      const decrypted = decrypt(encrypted, testKey);
      expect(decrypted).toBe(cardNumber);
    });

    it('should encrypt and decrypt a CVV correctly', () => {
      const cvv = '123';
      const encrypted = encrypt(cvv, testKey);
      const decrypted = decrypt(encrypted, testKey);
      expect(decrypted).toBe(cvv);
    });

    it('should produce different ciphertext for same plaintext (random IV)', () => {
      const plainText = '4111111111111111';
      const encrypted1 = encrypt(plainText, testKey);
      const encrypted2 = encrypt(plainText, testKey);
      expect(encrypted1).not.toBe(encrypted2);
    });

    it('should produce ciphertext in iv:authTag:data format', () => {
      const encrypted = encrypt('test', testKey);
      const parts = encrypted.split(':');
      expect(parts).toHaveLength(3);
      // IV should be 32 hex chars (16 bytes)
      expect(parts[0]).toHaveLength(32);
      // Auth tag should be 32 hex chars (16 bytes)
      expect(parts[1]).toHaveLength(32);
    });

    it('should handle empty string', () => {
      const encrypted = encrypt('', testKey);
      const decrypted = decrypt(encrypted, testKey);
      expect(decrypted).toBe('');
    });

    it('should handle long strings', () => {
      const longString = 'A'.repeat(1000);
      const encrypted = encrypt(longString, testKey);
      const decrypted = decrypt(encrypted, testKey);
      expect(decrypted).toBe(longString);
    });
  });

  describe('decryption with wrong key', () => {
    it('should throw an error when decrypting with a different key', () => {
      const encrypted = encrypt('4111111111111111', testKey);
      expect(() => decrypt(encrypted, differentKey)).toThrow();
    });
  });

  describe('invalid input', () => {
    it('should throw an error for malformed encrypted text', () => {
      expect(() => decrypt('invalid-data', testKey)).toThrow(
        'Invalid encrypted text format',
      );
    });

    it('should throw for tampered ciphertext', () => {
      const encrypted = encrypt('test', testKey);
      const parts = encrypted.split(':');
      // Tamper with the encrypted data
      parts[2] = 'ff' + parts[2].substring(2);
      const tampered = parts.join(':');
      expect(() => decrypt(tampered, testKey)).toThrow();
    });
  });
});
