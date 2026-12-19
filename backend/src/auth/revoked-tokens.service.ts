import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, QueryFailedError, Repository } from 'typeorm';
import { RevokedToken } from './revoked-token.entity.js';

const PG_UNIQUE_VIOLATION = '23505';

/** Автоматичне очищення чорного списку — щогодини. */
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000;

@Injectable()
export class RevokedTokensService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(RevokedTokensService.name);
  private cleanupTimer: NodeJS.Timeout | undefined;

  constructor(
    @InjectRepository(RevokedToken)
    private readonly revokedTokensRepository: Repository<RevokedToken>,
  ) {}

  /**
   * Щогодинне очищення вмикається разом із застосунком:
   * звичайний таймер без зовнішніх пакетів. `unref` не дає таймеру
   * утримувати процес у тестах.
   */
  onApplicationBootstrap(): void {
    this.cleanupTimer = setInterval(() => {
      void this.cleanupExpired();
    }, CLEANUP_INTERVAL_MS);
    this.cleanupTimer.unref();
  }

  onApplicationShutdown(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = undefined;
    }
  }

  /**
   * Додає токен у чорний список до кінця терміну дії.
   * Повторне відкликання того самого jti не є помилкою.
   */
  async revoke(jti: string, expiresAt: Date): Promise<void> {
    try {
      await this.revokedTokensRepository.save(
        this.revokedTokensRepository.create({ jti, expiresAt }),
      );
    } catch (error) {
      if (
        !(
          error instanceof QueryFailedError &&
          (error.driverError as { code?: string }).code === PG_UNIQUE_VIOLATION
        )
      ) {
        throw error;
      }
      // токен уже відкликано — другий logout з тим самим cookie
    }

    // випадково прибираємо прострочені записи, щоб чорний список не ріс
    await this.cleanupExpired();
  }

  async isRevoked(jti: string): Promise<boolean> {
    const revoked = await this.revokedTokensRepository.findOneBy({ jti });
    return revoked !== null;
  }

  /** Видаляє записи, чиї токени вже прострочені й все одно не працюють. */
  async cleanupExpired(): Promise<void> {
    const removed = await this.revokedTokensRepository.delete({
      expiresAt: LessThan(new Date()),
    });
    if (removed.affected && removed.affected > 0) {
      this.logger.log(`Видалено прострочених токенів: ${removed.affected}`);
    }
  }
}