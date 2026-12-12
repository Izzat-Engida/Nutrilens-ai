import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TimeModule } from '../time/time.module.js';
import { WeightEntry } from '../tracking/weight-entry.entity.js';
import { ProfileController } from './profile.controller.js';
import { Profile } from './profile.entity.js';
import { ProfileService } from './profile.service.js';
import { TargetSnapshot } from './target-snapshot.entity.js';

@Module({
  // WeightEntry is tracking's table; registered here because saving a weight records a weigh-in.
  imports: [
    TypeOrmModule.forFeature([Profile, WeightEntry, TargetSnapshot]),
    TimeModule,
  ],
  controllers: [ProfileController],
  providers: [ProfileService],
  exports: [ProfileService],
})
export class ProfileModule {}
