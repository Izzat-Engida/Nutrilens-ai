import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HealthController } from './health.controller.js';

@Module({
  // On SIGTERM, /ready answers 503 for a second before Nest closes, so the
  // platform stops sending traffic first (zero-downtime redeploys).
  imports: [TerminusModule.forRoot({ gracefulShutdownTimeoutMs: 1000 })],
  controllers: [HealthController],
})
export class HealthModule {}
