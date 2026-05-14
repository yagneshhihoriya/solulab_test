"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var PaymentsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const transaction_entity_1 = require("./entities/transaction.entity");
const transaction_history_entity_1 = require("./entities/transaction-history.entity");
const payment_response_dto_1 = require("./dto/payment-response.dto");
const cards_service_1 = require("../cards/cards.service");
const retry_service_1 = require("../retry/retry.service");
const mock_bank_service_1 = require("../bank/mock-bank.service");
const transaction_state_machine_1 = require("./state-machine/transaction-state.machine");
let PaymentsService = PaymentsService_1 = class PaymentsService {
    transactionRepository;
    historyRepository;
    cardsService;
    retryService;
    dataSource;
    logger = new common_1.Logger(PaymentsService_1.name);
    constructor(transactionRepository, historyRepository, cardsService, retryService, dataSource) {
        this.transactionRepository = transactionRepository;
        this.historyRepository = historyRepository;
        this.cardsService = cardsService;
        this.retryService = retryService;
        this.dataSource = dataSource;
    }
    async createPayment(userId, createPaymentDto, correlationId) {
        const existingTransaction = await this.transactionRepository.findOne({
            where: { idempotencyKey: createPaymentDto.idempotencyKey, userId },
            relations: ['card'],
        });
        if (existingTransaction) {
            this.logger.log(JSON.stringify({
                eventType: 'IDEMPOTENT_REQUEST',
                correlationId,
                transactionId: existingTransaction.id,
                idempotencyKey: createPaymentDto.idempotencyKey,
            }));
            return payment_response_dto_1.PaymentResponseDto.fromEntity(existingTransaction);
        }
        const card = await this.cardsService.findCardByToken(createPaymentDto.cardToken, userId);
        if (!card) {
            throw new common_1.ForbiddenException('Card not found or does not belong to this user');
        }
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();
        let transaction;
        try {
            transaction = queryRunner.manager.create(transaction_entity_1.Transaction, {
                userId,
                cardId: card.id,
                idempotencyKey: createPaymentDto.idempotencyKey,
                status: transaction_entity_1.TransactionStatus.INITIATED,
                amount: createPaymentDto.amount,
                currency: createPaymentDto.currency.toUpperCase(),
                description: createPaymentDto.description || null,
                retryCount: 0,
                metadata: { correlationId },
            });
            transaction = await queryRunner.manager.save(transaction_entity_1.Transaction, transaction);
            await this.recordHistory(queryRunner.manager, transaction.id, 'NONE', transaction_entity_1.TransactionStatus.INITIATED, 'Payment initiated');
            await this.transitionState(queryRunner.manager, transaction, transaction_entity_1.TransactionStatus.PROCESSING, 'Starting bank authorization');
            await queryRunner.commitTransaction();
        }
        catch (error) {
            await queryRunner.rollbackTransaction();
            if (error?.code === '23505') {
                const existing = await this.transactionRepository.findOne({
                    where: { idempotencyKey: createPaymentDto.idempotencyKey, userId },
                    relations: ['card'],
                });
                if (existing) {
                    return payment_response_dto_1.PaymentResponseDto.fromEntity(existing);
                }
            }
            throw error;
        }
        finally {
            await queryRunner.release();
        }
        try {
            const result = await this.retryService.executeWithRetry(card.token, createPaymentDto.amount, createPaymentDto.currency, transaction.id, correlationId);
            const { finalResponse, totalAttempts, wasRetried } = result;
            transaction.retryCount = totalAttempts - 1;
            if (finalResponse.success) {
                transaction.authorizationCode = finalResponse.authorizationCode || null;
                if (wasRetried) {
                    await this.transitionStateAndSave(transaction, transaction_entity_1.TransactionStatus.RETRYING, `Retried ${totalAttempts - 1} time(s) before success`);
                    await this.transitionStateAndSave(transaction, transaction_entity_1.TransactionStatus.PROCESSING, 'Final retry attempt succeeded');
                }
                await this.transitionStateAndSave(transaction, transaction_entity_1.TransactionStatus.AUTHORIZED, `Authorized by bank: ${finalResponse.authorizationCode}`);
                await this.transitionStateAndSave(transaction, transaction_entity_1.TransactionStatus.CAPTURED, 'Payment captured successfully');
                this.logger.log(JSON.stringify({
                    eventType: 'PAYMENT_CAPTURED',
                    correlationId,
                    transactionId: transaction.id,
                    amount: transaction.amount,
                    currency: transaction.currency,
                    authorizationCode: transaction.authorizationCode,
                    totalAttempts,
                }));
            }
            else {
                transaction.errorCode = finalResponse.errorCode || null;
                transaction.errorMessage = finalResponse.errorMessage || null;
                if (wasRetried &&
                    finalResponse.errorCode &&
                    (0, mock_bank_service_1.isRetryableError)(finalResponse.errorCode)) {
                    await this.transitionStateAndSave(transaction, transaction_entity_1.TransactionStatus.RETRYING, `Retried ${totalAttempts - 1} time(s), all failed`);
                }
                await this.transitionStateAndSave(transaction, transaction_entity_1.TransactionStatus.FAILED, `Bank declined: ${finalResponse.errorCode} - ${finalResponse.errorMessage}`);
                this.logger.warn(JSON.stringify({
                    eventType: 'PAYMENT_FAILED',
                    correlationId,
                    transactionId: transaction.id,
                    errorCode: finalResponse.errorCode,
                    errorMessage: finalResponse.errorMessage,
                    totalAttempts,
                }));
            }
        }
        catch (error) {
            transaction.errorCode = 'INTERNAL_ERROR';
            transaction.errorMessage =
                error instanceof Error ? error.message : 'Unknown error';
            await this.transitionStateAndSave(transaction, transaction_entity_1.TransactionStatus.FAILED, `Internal error: ${transaction.errorMessage}`);
            this.logger.error(JSON.stringify({
                eventType: 'PAYMENT_INTERNAL_ERROR',
                correlationId,
                transactionId: transaction.id,
                error: transaction.errorMessage,
            }));
        }
        const finalTransaction = await this.transactionRepository.findOne({
            where: { id: transaction.id },
            relations: ['card'],
        });
        return payment_response_dto_1.PaymentResponseDto.fromEntity(finalTransaction);
    }
    async getPayment(userId, transactionId) {
        const transaction = await this.transactionRepository.findOne({
            where: { id: transactionId, userId },
            relations: ['card', 'history'],
        });
        if (!transaction) {
            throw new common_1.NotFoundException('Transaction not found');
        }
        const response = payment_response_dto_1.PaymentResponseDto.fromEntity(transaction);
        response.history = transaction.history?.map((h) => ({
            fromStatus: h.fromStatus,
            toStatus: h.toStatus,
            reason: h.reason,
            createdAt: h.createdAt,
        }));
        return response;
    }
    async getUserPayments(userId, page = 1, limit = 20) {
        const [transactions, total] = await this.transactionRepository.findAndCount({
            where: { userId },
            relations: ['card'],
            order: { createdAt: 'DESC' },
            skip: (page - 1) * limit,
            take: limit,
        });
        return {
            data: transactions.map((t) => payment_response_dto_1.PaymentResponseDto.fromEntity(t)),
            total,
            page,
            limit,
        };
    }
    async transitionStateAndSave(transaction, newStatus, reason) {
        const oldStatus = transaction.status;
        (0, transaction_state_machine_1.validateTransition)(oldStatus, newStatus);
        transaction.status = newStatus;
        await this.transactionRepository.save(transaction);
        const history = this.historyRepository.create({
            transactionId: transaction.id,
            fromStatus: oldStatus,
            toStatus: newStatus,
            reason,
        });
        await this.historyRepository.save(history);
    }
    async transitionState(manager, transaction, newStatus, reason) {
        const oldStatus = transaction.status;
        (0, transaction_state_machine_1.validateTransition)(oldStatus, newStatus);
        transaction.status = newStatus;
        await manager.save(transaction_entity_1.Transaction, transaction);
        await this.recordHistory(manager, transaction.id, oldStatus, newStatus, reason);
    }
    async recordHistory(manager, transactionId, fromStatus, toStatus, reason) {
        const history = manager.create(transaction_history_entity_1.TransactionHistory, {
            transactionId,
            fromStatus,
            toStatus,
            reason,
        });
        await manager.save(transaction_history_entity_1.TransactionHistory, history);
    }
};
exports.PaymentsService = PaymentsService;
exports.PaymentsService = PaymentsService = PaymentsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(transaction_entity_1.Transaction)),
    __param(1, (0, typeorm_1.InjectRepository)(transaction_history_entity_1.TransactionHistory)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        cards_service_1.CardsService,
        retry_service_1.RetryService,
        typeorm_2.DataSource])
], PaymentsService);
//# sourceMappingURL=payments.service.js.map