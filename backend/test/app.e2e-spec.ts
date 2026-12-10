import { Body, Controller, Get, Module, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsEmail,
  IsNumber,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { ClientTimeZone } from '../src/common/decorators/client-time-zone.decorator.js';

// A throwaway controller that exercises the global pipe, filter and middleware.
class ItemDto {
  @IsString() food_name: string;
  @IsNumber() @Min(0) calories: number;
}
class ProbeDto {
  @IsEmail({}, { message: 'Enter a valid email.' }) email: string;
  @ValidateNested({ each: true })
  @ArrayMinSize(1)
  @Type(() => ItemDto)
  items: ItemDto[];
}

@Public()
@Controller('probe')
class ProbeController {
  @Post()
  echo(@Body() body: ProbeDto) {
    return body;
  }

  @Get('tz')
  tz(@ClientTimeZone() tz: string | null) {
    return { tz };
  }

  @Get('boom')
  boom() {
    throw new Error('secret internal detail');
  }
}
@Module({ controllers: [ProbeController] })
class ProbeModule {}

describe('App foundation (e2e)', () => {
  let app: NestExpressApplication;
  let http: App;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule, ProbeModule],
    }).compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>({
        logger: false,
      }),
    );
    await app.init();
    http = app.getHttpServer();
  });

  afterAll(async () => {
    await app.close();
  });

  it('answers liveness and readiness outside /api', async () => {
    await request(http)
      .get('/health')
      .expect(200)
      .expect((res) => expect(res.body.status).toBe('ok'));
    await request(http)
      .get('/ready')
      .expect(200)
      .expect((res) => expect(res.body.info.database.status).toBe('up'));
  });

  it('serves routes under /api with and without a trailing slash', async () => {
    await request(http).get('/api/probe/tz/').expect(200);
    await request(http).get('/api/probe/tz').expect(200);
  });

  it('returns validation errors as { field: [messages] } with nested paths', async () => {
    const res = await request(http)
      .post('/api/probe/')
      .send({ email: 'nope', items: [{ food_name: 'Injera', calories: -5 }] })
      .expect(400);
    expect(res.body).toEqual({
      email: ['Enter a valid email.'],
      'items.0.calories': ['calories must not be less than 0'],
    });
  });

  it('drops fields a DTO does not declare', async () => {
    const res = await request(http)
      .post('/api/probe/')
      .send({
        email: 'a@b.co',
        items: [{ food_name: 'Injera', calories: 125 }],
        is_admin: true,
      })
      .expect(201);
    expect(res.body).toEqual({
      email: 'a@b.co',
      items: [{ food_name: 'Injera', calories: 125 }],
    });
  });

  it('returns other errors as { detail }', async () => {
    const res = await request(http).get('/api/missing/').expect(404);
    expect(res.body).toEqual({ detail: expect.any(String) });
  });

  it('hides unexpected errors behind a generic 500', async () => {
    const res = await request(http).get('/api/probe/boom/').expect(500);
    expect(res.body).toEqual({ detail: 'Something went wrong on our side.' });
    expect(JSON.stringify(res.body)).not.toContain('secret');
  });

  it('gives every response a request id, keeping a well-formed incoming one', async () => {
    const fresh = await request(http).get('/health');
    expect(fresh.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);

    const kept = await request(http)
      .get('/api/missing/')
      .set('X-Request-Id', 'abc-123');
    expect(kept.headers['x-request-id']).toBe('abc-123');

    const replaced = await request(http)
      .get('/health')
      .set('X-Request-Id', 'bad id <script>');
    expect(replaced.headers['x-request-id']).not.toBe('bad id <script>');
  });

  it('reads a valid X-Timezone header and ignores an invalid one', async () => {
    await request(http)
      .get('/api/probe/tz/')
      .set('X-Timezone', 'Africa/Addis_Ababa')
      .expect(200, { tz: 'Africa/Addis_Ababa' });
    await request(http)
      .get('/api/probe/tz/')
      .set('X-Timezone', 'Mars/Olympus')
      .expect(200, { tz: null });
    await request(http).get('/api/probe/tz/').expect(200, { tz: null });
  });
});
