import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Transaction, TransactionStatus } from './entities/transaction.entity';
import { TransactionHistory } from './entities/transaction-history.entity';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentResponseDto } from './dto/payment-response.dto';
import { CardsService } from '../cards/cards.service';
import { RetryService } from '../retry/retry.service';
import { isRetryableError } from '../bank/mock-bank.service';
import {
  validateTransition,
  isTerminalState,
} from './state-machine/transaction-state.machine';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    @InjectRepository(TransactionHistory)
    private readonly historyRepository: Repository<TransactionHistory>,
    private readonly cardsService: CardsService,
    private readonly retryService: RetryService,
    private readonly dataSource: DataSource,
  ) {}

  async createPayment(
    userId: string,
    createPaymentDto: CreatePaymentDto,
    correlationId: string,
  ): Promise<PaymentResponseDto> {

    const existingTransaction = await this.transactionRepository.findOne({
      where: { idempotencyKey: createPaymentDto.idempotencyKey, userId },
      relations: ['card'],
    });

    if (existingTransaction) {
      this.logger.log(
        JSON.stringify({
          eventType: 'IDEMPOTENT_REQUEST',
          correlationId,
          transactionId: existingTransaction.id,
          idempotencyKey: createPaymentDto.idempotencyKey,
        }),
      );
      return PaymentResponseDto.fromEntity(existingTransaction);
    }

    const card = await this.cardsService.findCardByToken(
      createPaymentDto.cardToken,
      userId,
    );

    if (!card) {
      throw new ForbiddenException(
        'Card not found or does not belong to this user',
      );
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    let transaction: Transaction;

    try {
      transaction = queryRunner.manager.create(Transaction, {
        userId,
        cardId: card.id,
        idempotencyKey: createPaymentDto.idempotencyKey,
        status: TransactionStatus.INITIATED,
        amount: createPaymentDto.amount,
        currency: createPaymentDto.currency.toUpperCase(),
        description: createPaymentDto.description || null,
        retryCount: 0,
        metadata: { correlationId },
      });

      transaction = await queryRunner.manager.save(Transaction, transaction);

      await this.recordHistory(
        queryRunner.manager,
        transaction.id,
        'NONE',
        TransactionStatus.INITIATED,
        'Payment initiated',
      );

      await this.transitionState(
        queryRunner.manager,
        transaction,
        TransactionStatus.PROCESSING,
        'Starting bank authorization',
      );

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();

      if ((error as any)?.code === '23505') {
        const existing = await this.transactionRepository.findOne({
          where: { idempotencyKey: createPaymentDto.idempotencyKey, userId },
          relations: ['card'],
        });
        if (existing) {
          return PaymentResponseDto.fromEntity(existing);
        }
      }
      throw error;
    } finally {
      await queryRunner.release();
    }

    try {
      const result = await this.retryService.executeWithRetry(
        card.token,
        createPaymentDto.amount,
        createPaymentDto.currency,
        transaction.id,
        correlationId,
      );

      const { finalResponse, totalAttempts, wasRetried } = result;

      transaction.retryCount = totalAttempts - 1;

      if (finalResponse.success) {
        transaction.authorizationCode = finalResponse.authorizationCode || null;

        if (wasRetried) {
          await this.transitionStateAndSave(
            transaction,
            TransactionStatus.RETRYING,
            `Retried ${totalAttempts - 1} time(s) before success`,
          );
          await this.transitionStateAndSave(
            transaction,
            TransactionStatus.PROCESSING,
            'Final retry attempt succeeded',
          );
        }

        await this.transitionStateAndSave(
          transaction,
          TransactionStatus.AUTHORIZED,
          `Authorized by bank: ${finalResponse.authorizationCode}`,
        );
        await this.transitionStateAndSave(
          transaction,
          TransactionStatus.CAPTURED,
          'Payment captured successfully',
        );

        this.logger.log(
          JSON.stringify({
            eventType: 'PAYMENT_CAPTURED',
            correlationId,
            transactionId: transaction.id,
            amount: transaction.amount,
            currency: transaction.currency,
            authorizationCode: transaction.authorizationCode,
            totalAttempts,
          }),
        );
      } else {
        transaction.errorCode = finalResponse.errorCode || null;
        transaction.errorMessage = finalResponse.errorMessage || null;

        if (
          wasRetried &&
          finalResponse.errorCode &&
          isRetryableError(finalResponse.errorCode)
        ) {
          await this.transitionStateAndSave(
            transaction,
            TransactionStatus.RETRYING,
            `Retried ${totalAttempts - 1} time(s), all failed`,
          );
        }

        await this.transitionStateAndSave(
          transaction,
          TransactionStatus.FAILED,
          `Bank declined: ${finalResponse.errorCode} - ${finalResponse.errorMessage}`,
        );

        this.logger.warn(
          JSON.stringify({
            eventType: 'PAYMENT_FAILED',
            correlationId,
            transactionId: transaction.id,
            errorCode: finalResponse.errorCode,
            errorMessage: finalResponse.errorMessage,
            totalAttempts,
          }),
        );
      }
    } catch (error) {
      transaction.errorCode = 'INTERNAL_ERROR';
      transaction.errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      await this.transitionStateAndSave(
        transaction,
        TransactionStatus.FAILED,
        `Internal error: ${transaction.errorMessage}`,
      );

      this.logger.error(
        JSON.stringify({
          eventType: 'PAYMENT_INTERNAL_ERROR',
          correlationId,
          transactionId: transaction.id,
          error: transaction.errorMessage,
        }),
      );
    }

    const finalTransaction = await this.transactionRepository.findOne({
      where: { id: transaction.id },
      relations: ['card'],
    });

    return PaymentResponseDto.fromEntity(finalTransaction);
  }

  async getPayment(
    userId: string,
    transactionId: string,
  ): Promise<PaymentResponseDto> {
    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId, userId },
      relations: ['card', 'history'],
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const response = PaymentResponseDto.fromEntity(transaction);
    (response as any).history = transaction.history?.map((h) => ({
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      reason: h.reason,
      createdAt: h.createdAt,
    }));

    return response;
  }

  async getUserPayments(
    userId: string,
    page: number = 1,
    limit: number = 20,
  ): Promise<{
    data: PaymentResponseDto[];
    total: number;
    page: number;
    limit: number;
  }> {
    const [transactions, total] = await this.transactionRepository.findAndCount(
      {
        where: { userId },
        relations: ['card'],
        order: { createdAt: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      },
    );

    return {
      data: transactions.map((t) => PaymentResponseDto.fromEntity(t)),
      total,
      page,
      limit,
    };
  }

  private async transitionStateAndSave(
    transaction: Transaction,
    newStatus: TransactionStatus,
    reason: string,
  ): Promise<void> {
    const oldStatus = transaction.status;


    validateTransition(oldStatus, newStatus);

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

  private async transitionState(
    manager: any,
    transaction: Transaction,
    newStatus: TransactionStatus,
    reason: string,
  ): Promise<void> {
    const oldStatus = transaction.status;
    validateTransition(oldStatus, newStatus);

    transaction.status = newStatus;
    await manager.save(Transaction, transaction);

    await this.recordHistory(
      manager,
      transaction.id,
      oldStatus,
      newStatus,
      reason,
    );
  }

  private async recordHistory(
    manager: any,
    transactionId: string,
    fromStatus: string,
    toStatus: string,
    reason: string,
  ): Promise<void> {
    const history = manager.create(TransactionHistory, {
      transactionId,
      fromStatus,
      toStatus,
      reason,
    });
    await manager.save(TransactionHistory, history);
  }
}
