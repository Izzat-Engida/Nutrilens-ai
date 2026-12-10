import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { ValidationFailedException } from '../common/pipes/validation.pipe.js';
import { nutritionForPortion } from '../foods/food.mapper.js';
import { FoodsService } from '../foods/foods.service.js';
import { ImageStorage } from '../storage/image-storage.js';
import type { ConfirmFoodAnalysisDto } from './dto/confirm-food-analysis.dto.js';
import { FoodAnalysis } from './food-analysis.entity.js';
import { toFoodAnalysisDto } from './food-analysis.mapper.js';
import { FoodPrediction } from './food-prediction.entity.js';
import { FoodRecognizer, type RecognizedFood } from './food-recognizer.js';
import { detectImageType, type UploadedImage } from './image-type.js';

const notFound = () => new NotFoundException('Scan not found.');

/** Photo in, likely foods out; then the user confirms what it was and how much. */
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
  ) {}

  /**
   * Stores the photo and asks the recogniser. A recogniser failure is not an
   * error for the user: the scan is saved as `failed` with no guesses, and the
   * app offers to log the meal by hand.
   */
  async analyze(userId: number, image: UploadedImage | undefined) {
    if (!image || image.size === 0) {
      throw new ValidationFailedException({
        image: ['Add a photo of your meal.'],
      });
    }
    const type = detectImageType(image.buffer);
    if (!type) {
      throw new ValidationFailedException({
        image: ['Send a JPEG, PNG or WebP photo.'],
      });
    }

    const imagePath = await this.images.save(userId, image.buffer, type);
    let guesses: RecognizedFood[] = [];
    let status = 'completed';
    try {
      guesses = await this.recognizer.recognize(image.buffer);
    } catch (error) {
      status = 'failed';
      this.logger.error('Food recognition failed', {
        userId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
    if (status === 'completed' && guesses.length === 0) status = 'failed';

    const id = await this.dataSource.transaction(async (manager) => {
      const { id } = await manager.getRepository(FoodAnalysis).save(
        manager.getRepository(FoodAnalysis).create({
          userId,
          status,
          imagePath,
          detectedFood: guesses[0]?.label ?? '',
          confidence: guesses[0]?.confidence ?? null,
          estimatedPortionGrams: null,
          calories: null,
          protein: null,
          carbohydrates: null,
          fat: null,
        }),
      );
      if (guesses.length > 0) {
        await manager.getRepository(FoodPrediction).insert(
          guesses.map((guess, rank) => ({
            analysisId: id,
            label: guess.label.slice(0, 100),
            confidence: guess.confidence,
            rank,
          })),
        );
      }
      return id;
    });
    return this.get(userId, id);
  }

  /** Newest first. */
  async history(userId: number) {
    const analyses = await this.analyses.find({
      where: { userId },
      relations: { predictions: true },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    return analyses.map(toFoodAnalysisDto);
  }

  async get(userId: number, id: number) {
    const analysis = await this.analyses.findOne({
      where: { id, userId },
      relations: { predictions: true },
    });
    if (!analysis) throw notFound();
    return toFoodAnalysisDto(analysis);
  }

  /**
   * The user's answer: the food (the top guess if not given) and the portion
   * (the food's usual serving if not given). Nutrition comes from the food
   * table; for a food it doesn't know, nutrition stays empty.
   */
  async confirm(userId: number, id: number, body: ConfirmFoodAnalysisDto) {
    const analysis = await this.analyses.findOneBy({ id, userId });
    if (!analysis) throw notFound();

    const detectedFood = body.detected_food ?? analysis.detectedFood;
    if (!detectedFood) {
      throw new ValidationFailedException({
        detected_food: ['Choose the food.'],
      });
    }
    const food = await this.foods.findByLabel(detectedFood);
    const grams = body.estimated_portion_grams ?? food?.servingGrams ?? null;
    const nutrition =
      food && grams !== null ? nutritionForPortion(food, grams) : null;

    await this.analyses.update(
      { id, userId },
      {
        status: 'confirmed',
        detectedFood,
        estimatedPortionGrams: grams,
        calories: nutrition?.calories ?? null,
        protein: nutrition?.protein ?? null,
        carbohydrates: nutrition?.carbohydrates ?? null,
        fat: nutrition?.fat ?? null,
      },
    );
    return this.get(userId, id);
  }
}
