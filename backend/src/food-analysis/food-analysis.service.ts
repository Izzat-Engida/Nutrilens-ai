import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, type EntityManager, Repository } from 'typeorm';
import { ValidationFailedException } from '../common/pipes/validation.pipe.js';
import { nutritionForPortion } from '../foods/food.mapper.js';
import { normalizeFoodName } from '../foods/food-names.js';
import { FoodsService } from '../foods/foods.service.js';
import { ProductLookupUnavailableError } from '../products/product-lookup.js';
import { ProductsService } from '../products/products.service.js';
import { ImageStorage } from '../storage/image-storage.js';
import type {
  ConfirmFoodAnalysisDto,
  ConfirmItemDto,
} from './dto/confirm-food-analysis.dto.js';
import { FoodAnalysisItem } from './food-analysis-item.entity.js';
import {
  FoodAnalysis,
  type ScanFailure,
  type ScanStatus,
} from './food-analysis.entity.js';
import { toFoodAnalysisDto } from './food-analysis.mapper.js';
import {
  FoodRecognizer,
  type MealInput,
  RecognizerBusyError,
} from './food-recognizer.js';
import { detectImageType, type UploadedImage } from './image-type.js';
import { shrinkPhoto } from './photo-shrink.js';

const notFound = () => new NotFoundException('Scan not found.');

const MIME_TYPES = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
} as const;

const round1 = (value: number) => Math.round(value * 10) / 10;

/** An item ready to store, without its scan and position. */
type ItemFields = Omit<
  FoodAnalysisItem,
  'id' | 'analysisId' | 'analysis' | 'position'
>;

interface Outcome {
  status: ScanStatus;
  failureReason: ScanFailure | null;
  items: ItemFields[];
}

/**
 * A meal in (photo, description or both), the foods in it out; then the user
 * confirms what it really was and how much. Nutrition comes from the food
 * table when the food is in it, otherwise from the recogniser's estimate.
 */
@Injectable()
export class FoodAnalysisService {
  private readonly logger = new Logger(FoodAnalysisService.name);

  constructor(
    @InjectRepository(FoodAnalysis)
    private readonly analyses: Repository<FoodAnalysis>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly recognizer: FoodRecognizer,
    private readonly images: ImageStorage,
    private readonly foods: FoodsService,
    private readonly products: ProductsService,
  ) {}

  /**
   * Shrinks and stores the photo (if any) and asks the recogniser. A recogniser failure
   * is not an error for the user: the scan is saved as `failed` with the
   * reason, and the app offers to retry with a hint or log the meal by hand.
   */
  async analyze(
    userId: number,
    image: UploadedImage | undefined,
    description: string | undefined,
  ) {
    const hasImage = Boolean(image && image.size > 0);
    if (!hasImage && !description) {
      throw new ValidationFailedException({
        image: ['Add a photo of your meal, or describe what you ate.'],
      });
    }

    let input: MealInput['image'] = null;
    let imagePath: string | null = null;
    if (image && hasImage) {
      const type = detectImageType(image.buffer);
      if (!type) {
        throw new ValidationFailedException({
          image: ['Send a JPEG, PNG or WebP photo.'],
        });
      }
      const photo = await shrinkPhoto(image.buffer, type);
      if (!photo) {
        throw new ValidationFailedException({
          image: ['That photo couldn’t be opened. Try another one.'],
        });
      }
      imagePath = await this.images.save(userId, photo.bytes, photo.type);
      input = { bytes: photo.bytes, mimeType: MIME_TYPES[photo.type] };
    }

    const outcome = await this.recognize(userId, {
      image: input,
      description: description ?? null,
    });
    const id = await this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(FoodAnalysis);
      const { id } = await repo.save(
        repo.create({
          userId,
          status: outcome.status,
          failureReason: outcome.failureReason,
          imagePath,
          description: description ?? null,
        }),
      );
      await this.replaceItems(manager, id, outcome.items);
      return id;
    });
    return this.get(userId, id);
  }

  /**
   * A packaged product by its barcode: one item, a serving of it (100 g when
   * the pack doesn't say), with the label's nutrition. An unknown product is
   * saved as `failed` / `unrecognized` and an unreachable database as
   * `failed` / `busy`, like a photo scan, so the app offers the same ways on.
   */
  async scanBarcode(userId: number, barcode: string) {
    let outcome: Outcome;
    try {
      const product = await this.products.find(barcode);
      if (!product) {
        outcome = {
          status: 'failed',
          failureReason: 'unrecognized',
          items: [],
        };
      } else {
        const grams = product.servingGrams ?? 100;
        const factor = grams / 100;
        const name = product.brand
          ? `${product.brand} ${product.name}`
          : product.name;
        outcome = {
          status: 'completed',
          failureReason: null,
          items: [
            {
              name: name.slice(0, 100),
              confidence: 1,
              grams,
              calories: Math.round(product.calories * factor),
              protein: round1(product.protein * factor),
              carbohydrates: round1(product.carbs * factor),
              fat: round1(product.fat * factor),
              nutritionSource: 'barcode',
              alternatives: '[]',
            },
          ],
        };
      }
    } catch (error) {
      if (!(error instanceof ProductLookupUnavailableError)) throw error;
      this.logger.error('Product lookup unavailable', {
        userId,
        reason:
          error.cause instanceof Error ? error.cause.message.slice(0, 200) : '',
      });
      outcome = { status: 'failed', failureReason: 'busy', items: [] };
    }

    const id = await this.dataSource.transaction(async (manager) => {
      const { id } = await manager.getRepository(FoodAnalysis).save(
        manager.getRepository(FoodAnalysis).create({
          userId,
          status: outcome.status,
          failureReason: outcome.failureReason,
          imagePath: null,
          description: null,
          barcode,
        }),
      );
      await this.replaceItems(manager, id, outcome.items);
      return id;
    });
    return this.get(userId, id);
  }

  /** Runs the scan again on the same photo, with the user's hint. */
  async reanalyze(userId: number, id: number, description: string) {
    const analysis = await this.analyses.findOneBy({ id, userId });
    if (!analysis) throw notFound();
    if (analysis.status === 'confirmed') {
      throw new ConflictException(
        'This meal is already saved, so it can’t be analysed again.',
      );
    }

    let image: MealInput['image'] = null;
    if (analysis.imagePath) {
      const bytes = await this.images.read(analysis.imagePath);
      const type = detectImageType(bytes);
      if (type) image = { bytes, mimeType: MIME_TYPES[type] };
    }

    const outcome = await this.recognize(userId, { image, description });
    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(FoodAnalysis).update(
        { id, userId },
        {
          status: outcome.status,
          failureReason: outcome.failureReason,
          description,
        },
      );
      await this.replaceItems(manager, id, outcome.items);
    });
    return this.get(userId, id);
  }

  /** The scan's photo and its type; not found for another user's scan or one without a photo. */
  async image(userId: number, id: number) {
    const analysis = await this.analyses.findOneBy({ id, userId });
    if (!analysis?.imagePath) throw new NotFoundException('Photo not found.');
    const bytes = await this.images.read(analysis.imagePath);
    const type = detectImageType(bytes);
    if (!type) throw new NotFoundException('Photo not found.');
    return { bytes, mimeType: MIME_TYPES[type] };
  }

  /** Newest first. */
  async history(userId: number) {
    const analyses = await this.analyses.find({
      where: { userId },
      relations: { items: true },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    return analyses.map(toFoodAnalysisDto);
  }

  async get(userId: number, id: number) {
    const analysis = await this.analyses.findOne({
      where: { id, userId },
      relations: { items: true },
    });
    if (!analysis) throw notFound();
    return toFoodAnalysisDto(analysis);
  }

  /**
   * The user's answer: the foods on the plate and how much of each. A food
   * in the food table gets the table's nutrition; one the recogniser found
   * keeps its estimate, scaled to the new portion. A food that is neither
   * has no known nutrition, so it is refused with a way forward.
   */
  async confirm(userId: number, id: number, body: ConfirmFoodAnalysisDto) {
    const analysis = await this.analyses.findOne({
      where: { id, userId },
      relations: { items: true },
    });
    if (!analysis) throw notFound();
    const found = [...analysis.items].sort((a, b) => a.position - b.position);

    const wanted: ConfirmItemDto[] =
      body.items ?? found.map(({ name, grams }) => ({ name, grams }));
    if (wanted.length === 0) {
      throw new ValidationFailedException({
        items: ['Add at least one food.'],
      });
    }

    const items: ItemFields[] = [];
    const unknown: string[] = [];
    for (const { name, grams } of wanted) {
      const key = normalizeFoodName(name);
      const recognized = found.find(
        (item) => normalizeFoodName(item.name) === key,
      );
      const food = await this.foods.findByLabel(name);
      const base = {
        name,
        confidence: recognized?.confidence ?? null,
        alternatives: recognized?.alternatives ?? '[]',
      };
      // A product's label beats the food table: "Banana chips" is not a banana.
      if (food && recognized?.nutritionSource !== 'barcode') {
        items.push({
          ...base,
          grams,
          ...nutritionForPortion(food, grams),
          nutritionSource: 'food_table',
        });
      } else if (recognized) {
        const factor = grams / recognized.grams;
        items.push({
          ...base,
          grams,
          calories: Math.round(recognized.calories * factor),
          protein: round1(recognized.protein * factor),
          carbohydrates: round1(recognized.carbohydrates * factor),
          fat: round1(recognized.fat * factor),
          nutritionSource: recognized.nutritionSource,
        });
      } else {
        unknown.push(name);
      }
    }
    if (unknown.length > 0) {
      throw new ValidationFailedException({
        items: unknown.map(
          (name) =>
            `We don’t have nutrition for “${name}”. Pick a food from the list, or try again with a hint.`,
        ),
      });
    }

    await this.dataSource.transaction(async (manager) => {
      await manager
        .getRepository(FoodAnalysis)
        .update({ id, userId }, { status: 'confirmed', failureReason: null });
      await this.replaceItems(manager, id, items);
    });
    return this.get(userId, id);
  }

  /** Asks the recogniser and turns its answer (or failure) into scan fields. */
  private async recognize(userId: number, input: MealInput): Promise<Outcome> {
    try {
      const recognized = await this.recognizer.recognize(input);
      if (recognized.length === 0) {
        return { status: 'failed', failureReason: 'unrecognized', items: [] };
      }
      const items: ItemFields[] = [];
      for (const item of recognized) {
        const food = await this.foods.findByLabel(item.name);
        items.push({
          name: (food?.name ?? item.name).slice(0, 100),
          confidence: item.confidence,
          grams: item.grams,
          ...(food ? nutritionForPortion(food, item.grams) : item.nutrition),
          nutritionSource: food ? 'food_table' : 'ai',
          alternatives: JSON.stringify(item.alternatives),
        });
      }
      return { status: 'completed', failureReason: null, items };
    } catch (error) {
      const busy = error instanceof RecognizerBusyError;
      this.logger.error(
        busy ? 'Food recogniser busy' : 'Food recognition failed',
        {
          userId,
          error: error instanceof Error ? error.message : String(error),
          // The provider's answer behind "busy": 429 quota, 503 overloaded, 504 too slow.
          ...(busy && error.cause instanceof Error
            ? {
                status: (error.cause as { status?: unknown }).status,
                reason: error.cause.message.slice(0, 200),
              }
            : {}),
        },
      );
      return {
        status: 'failed',
        failureReason: busy ? 'busy' : 'error',
        items: [],
      };
    }
  }

  private async replaceItems(
    manager: EntityManager,
    analysisId: number,
    items: ItemFields[],
  ) {
    const repo = manager.getRepository(FoodAnalysisItem);
    await repo.delete({ analysisId });
    if (items.length > 0) {
      await repo.insert(
        items.map((item, position) => ({ ...item, analysisId, position })),
      );
    }
  }
}
