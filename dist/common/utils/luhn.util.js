"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateLuhn = validateLuhn;
exports.detectCardBrand = detectCardBrand;
exports.getLastFourDigits = getLastFourDigits;
function validateLuhn(cardNumber) {
    const digits = cardNumber.replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 19) {
        return false;
    }
    let sum = 0;
    let isEven = false;
    for (let i = digits.length - 1; i >= 0; i--) {
        let digit = parseInt(digits[i], 10);
        if (isEven) {
            digit *= 2;
            if (digit > 9) {
                digit -= 9;
            }
        }
        sum += digit;
        isEven = !isEven;
    }
    return sum % 10 === 0;
}
function detectCardBrand(cardNumber) {
    const digits = cardNumber.replace(/\D/g, '');
    if (/^4[0-9]{12}(?:[0-9]{3})?$/.test(digits)) {
        return 'VISA';
    }
    if (/^5[1-5][0-9]{14}$/.test(digits) || /^2[2-7][0-9]{14}$/.test(digits)) {
        return 'MASTERCARD';
    }
    if (/^3[47][0-9]{13}$/.test(digits)) {
        return 'AMEX';
    }
    if (/^6(?:011|5[0-9]{2})[0-9]{12}$/.test(digits)) {
        return 'DISCOVER';
    }
    if (/^3(?:0[0-5]|[68][0-9])[0-9]{11}$/.test(digits)) {
        return 'DINERS_CLUB';
    }
    if (/^35(?:2[89]|[3-8][0-9])[0-9]{12}$/.test(digits)) {
        return 'JCB';
    }
    return 'UNKNOWN';
}
function getLastFourDigits(cardNumber) {
    const digits = cardNumber.replace(/\D/g, '');
    return digits.slice(-4);
}
//# sourceMappingURL=luhn.util.js.map