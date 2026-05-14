"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateTransition = validateTransition;
exports.isTerminalState = isTerminalState;
const common_1 = require("@nestjs/common");
const transaction_entity_1 = require("../entities/transaction.entity");
const VALID_TRANSITIONS = {
    [transaction_entity_1.TransactionStatus.INITIATED]: [transaction_entity_1.TransactionStatus.PROCESSING],
    [transaction_entity_1.TransactionStatus.PROCESSING]: [
        transaction_entity_1.TransactionStatus.AUTHORIZED,
        transaction_entity_1.TransactionStatus.FAILED,
        transaction_entity_1.TransactionStatus.RETRYING,
    ],
    [transaction_entity_1.TransactionStatus.AUTHORIZED]: [transaction_entity_1.TransactionStatus.CAPTURED],
    [transaction_entity_1.TransactionStatus.CAPTURED]: [],
    [transaction_entity_1.TransactionStatus.FAILED]: [],
    [transaction_entity_1.TransactionStatus.RETRYING]: [
        transaction_entity_1.TransactionStatus.PROCESSING,
        transaction_entity_1.TransactionStatus.FAILED,
    ],
};
function validateTransition(from, to) {
    const allowedTransitions = VALID_TRANSITIONS[from];
    if (!allowedTransitions || !allowedTransitions.includes(to)) {
        throw new common_1.BadRequestException(`Invalid state transition: ${from} → ${to}. Allowed transitions from ${from}: [${allowedTransitions?.join(', ') || 'none'}]`);
    }
}
function isTerminalState(status) {
    return (status === transaction_entity_1.TransactionStatus.CAPTURED || status === transaction_entity_1.TransactionStatus.FAILED);
}
//# sourceMappingURL=transaction-state.machine.js.map