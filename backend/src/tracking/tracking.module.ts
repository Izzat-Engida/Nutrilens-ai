import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Profile } from '../profile/profile.entity.js';
import { TimeModule } from '../time/time.module.js';
import { TrackingController } from './tracking.controller.js';
import { TrackingService } from './tracking.service.js';
import { WaterDay } from './water-day.entity.js';
import { WaterController } from './water.controller.js';
import { WaterService } from './water.service.js';
import { WeightEntry } from './weight-entry.entity.js';

@Module({
  // Profile is registered here because weigh-ins keep the profile's weight current.
  imports: [
    TypeOrmModule.forFeature([WeightEntry, WaterDay, Profile]),
    TimeModule,
  ],
  controllers: [TrackingController, WaterController],
  providers: [TrackingService, WaterService],
})
export class TrackingModule {}
