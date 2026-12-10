import { Module } from '@nestjs/common';
import { Clock } from './clock.js';
import { TimeZoneService } from './time-zone.service.js';

/** The clock and "which day is it for this user". Imported by features that count days. */
@Module({
  providers: [Clock, TimeZoneService],
  exports: [Clock, TimeZoneService],
})
export class TimeModule {}
