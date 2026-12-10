import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Profile } from '../profile/profile.entity.js';
import { TimeModule } from '../time/time.module.js';
import { TrackingController } from './tracking.controller.js';
import { TrackingService } from './tracking.service.js';
import { WeightEntry } from './weight-entry.entity.js';

@Module({
  // Profile is registered here because weigh-ins keep the profile's weight current.
  imports: [TypeOrmModule.forFeature([WeightEntry, Profile]), TimeModule],
  controllers: [TrackingController],
  providers: [TrackingService],
})
export class TrackingModule {}
