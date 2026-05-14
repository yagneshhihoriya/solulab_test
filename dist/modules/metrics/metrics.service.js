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
Object.defineProperty(exports, "__esModule", { value: true });
exports.MetricsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const transaction_entity_1 = require("../payments/entities/transaction.entity");
let MetricsService = class MetricsService {
    transactionRepository;
    startTime = Date.now();
    constructor(transactionRepository) {
        this.transactionRepository = transactionRepository;
    }
    async getMetrics() {
        const totalTransactions = await this.transactionRepository.count();
        const successfulTransactions = await this.transactionRepository.count({
            where: { status: transaction_entity_1.TransactionStatus.CAPTURED },
        });
        const failedTransactions = await this.transactionRepository.count({
            where: { status: transaction_entity_1.TransactionStatus.FAILED },
        });
        const completedTransactions = successfulTransactions + failedTransactions;
        const successRate = completedTransactions > 0
            ? parseFloat(((successfulTransactions / completedTransactions) * 100).toFixed(2))
            : 0;
        const statusCounts = await this.transactionRepository
            .createQueryBuilder('t')
            .select('t.status', 'status')
            .addSelect('COUNT(*)', 'count')
            .groupBy('t.status')
            .getRawMany();
        const transactionsByStatus = {};
        statusCounts.forEach((row) => {
            transactionsByStatus[row.status] = parseInt(row.count, 10);
        });
        const failureCounts = await this.transactionRepository
            .createQueryBuilder('t')
            .select('t.error_code', 'errorCode')
            .addSelect('COUNT(*)', 'count')
            .where('t.status = :status', { status: transaction_entity_1.TransactionStatus.FAILED })
            .andWhere('t.error_code IS NOT NULL')
            .groupBy('t.error_code')
            .getRawMany();
        const failureBreakdown = {};
        failureCounts.forEach((row) => {
            failureBreakdown[row.errorCode] = parseInt(row.count, 10);
        });
        const avgResult = await this.transactionRepository
            .createQueryBuilder('t')
            .select('AVG(EXTRACT(EPOCH FROM (t.updated_at - t.created_at)) * 1000)', 'avgMs')
            .where('t.status IN (:...statuses)', {
            statuses: [transaction_entity_1.TransactionStatus.CAPTURED, transaction_entity_1.TransactionStatus.FAILED],
        })
            .getRawOne();
        const averageResponseTimeMs = avgResult?.avgMs
            ? parseFloat(parseFloat(avgResult.avgMs).toFixed(1))
            : 0;
        const uptimeMs = Date.now() - this.startTime;
        const uptime = this.formatUptime(uptimeMs);
        return {
            totalTransactions,
            successfulTransactions,
            failedTransactions,
            successRate,
            averageResponseTimeMs,
            transactionsByStatus,
            failureBreakdown,
            uptime,
        };
    }
    formatUptime(ms) {
        const seconds = Math.floor(ms / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        const h = hours % 24;
        const m = minutes % 60;
        const s = seconds % 60;
        const parts = [];
        if (days > 0)
            parts.push(`${days}d`);
        if (h > 0)
            parts.push(`${h}h`);
        if (m > 0)
            parts.push(`${m}m`);
        if (s > 0 || parts.length === 0)
            parts.push(`${s}s`);
        return parts.join(' ');
    }
};
exports.MetricsService = MetricsService;
exports.MetricsService = MetricsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(transaction_entity_1.Transaction)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], MetricsService);
//# sourceMappingURL=metrics.service.js.map