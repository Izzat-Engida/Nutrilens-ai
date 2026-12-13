import { Injectable } from '@nestjs/common';

/** The current time, injectable so tests can pin "today". */
@Injectable()
export class Clock {
  now(): Date {
    return new Date();
  }
}
