import { EventEmitter } from 'events';
import * as tf from '@tensorflow/tfjs-node';

export interface PredictionInput {
  userId: string;
  historicalData: number[];
  features: Record<string, number>;
  timeframe: number;
}

export interface PredictionOutput {
  prediction: number;
  confidence: number;
  factors: Record<string, number>;
  recommendations: string[];
}

export interface ModelMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  loss: number;
}

export interface TrainingData {
  inputs: number[][];
  outputs: number[][];
  validationSplit: number;
}

class MachineLearningService extends EventEmitter {
  private models: Map<string, tf.LayersModel> = new Map();
  private isInitialized: boolean = false;
  private trainingHistory: Map<string, any[]> = new Map();

  constructor() {
    super();
  }

  /**
   * Initializes the ML service and loads pre-trained models
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      await this.loadModels();
      this.isInitialized = true;
      this.emit('initialized');
      console.log('ML Service initialized successfully');
    } catch (error) {
      console.error('Failed to initialize ML Service:', error);
      throw error;
    }
  }

  /**
   * Loads pre-trained models
   */
  private async loadModels(): Promise<void> {
    // Load carbon offset prediction model
    await this.loadOrCreateModel('carbonPrediction', this.createCarbonPredictionModel());
    
    // Load user behavior model
    await this.loadOrCreateModel('userBehavior', this.createUserBehaviorModel());
    
    // Load fraud detection model
    await this.loadOrCreateModel('fraudDetection', this.createFraudDetectionModel());
    
    // Load recommendation model
    await this.loadOrCreateModel('recommendation', this.createRecommendationModel());
  }

  /**
   * Loads or creates a model
   */
  private async loadOrCreateModel(name: string, model: tf.LayersModel): Promise<void> {
    try {
      const loadedModel = await tf.loadLayersModel(`file://./models/${name}/model.json`);
      this.models.set(name, loadedModel);
      console.log(`Loaded model: ${name}`);
    } catch (error) {
      this.models.set(name, model);
      console.log(`Created new model: ${name}`);
    }
  }

  /**
   * Creates carbon offset prediction model
   */
  private createCarbonPredictionModel(): tf.LayersModel {
    const model = tf.sequential();
    
    model.add(tf.layers.dense({
      units: 128,
      activation: 'relu',
      inputShape: [10],
    }));
    
    model.add(tf.layers.dropout({ rate: 0.2 }));
    
    model.add(tf.layers.dense({
      units: 64,
      activation: 'relu',
    }));
    
    model.add(tf.layers.dropout({ rate: 0.2 }));
    
    model.add(tf.layers.dense({
      units: 32,
      activation: 'relu',
    }));
    
    model.add(tf.layers.dense({
      units: 1,
      activation: 'linear',
    }));
    
    model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'meanSquaredError',
      metrics: ['mae'],
    });
    
    return model;
  }

  /**
   * Creates user behavior prediction model
   */
  private createUserBehaviorModel(): tf.LayersModel {
    const model = tf.sequential();
    
    model.add(tf.layers.dense({
      units: 256,
      activation: 'relu',
      inputShape: [20],
    }));
    
    model.add(tf.layers.batchNormalization());
    model.add(tf.layers.dropout({ rate: 0.3 }));
    
    model.add(tf.layers.dense({
      units: 128,
      activation: 'relu',
    }));
    
    model.add(tf.layers.batchNormalization());
    model.add(tf.layers.dropout({ rate: 0.3 }));
    
    model.add(tf.layers.dense({
      units: 64,
      activation: 'relu',
    }));
    
    model.add(tf.layers.dense({
      units: 5,
      activation: 'softmax',
    }));
    
    model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'categoricalCrossentropy',
      metrics: ['accuracy'],
    });
    
    return model;
  }

  /**
   * Creates fraud detection model
   */
  private createFraudDetectionModel(): tf.LayersModel {
    const model = tf.sequential();
    
    model.add(tf.layers.dense({
      units: 64,
      activation: 'relu',
      inputShape: [15],
    }));
    
    model.add(tf.layers.dropout({ rate: 0.4 }));
    
    model.add(tf.layers.dense({
      units: 32,
      activation: 'relu',
    }));
    
    model.add(tf.layers.dropout({ rate: 0.4 }));
    
    model.add(tf.layers.dense({
      units: 16,
      activation: 'relu',
    }));
    
    model.add(tf.layers.dense({
      units: 1,
      activation: 'sigmoid',
    }));
    
    model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'binaryCrossentropy',
      metrics: ['accuracy', 'precision', 'recall'],
    });
    
    return model;
  }

  /**
   * Creates recommendation model
   */
  private createRecommendationModel(): tf.LayersModel {
    const model = tf.sequential();
    
    model.add(tf.layers.dense({
      units: 512,
      activation: 'relu',
      inputShape: [50],
    }));
    
    model.add(tf.layers.batchNormalization());
    model.add(tf.layers.dropout({ rate: 0.3 }));
    
    model.add(tf.layers.dense({
      units: 256,
      activation: 'relu',
    }));
    
    model.add(tf.layers.batchNormalization());
    model.add(tf.layers.dropout({ rate: 0.3 }));
    
    model.add(tf.layers.dense({
      units: 128,
      activation: 'relu',
    }));
    
    model.add(tf.layers.dense({
      units: 10,
      activation: 'softmax',
    }));
    
    model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'categoricalCrossentropy',
      metrics: ['accuracy'],
    });
    
    return model;
  }

  /**
   * Predicts carbon offset for a user
   */
  async predictCarbonOffset(input: PredictionInput): Promise<PredictionOutput> {
    const model = this.models.get('carbonPrediction');
    if (!model) throw new Error('Carbon prediction model not loaded');

    const inputTensor = tf.tensor2d([input.historicalData]);
    const prediction = model.predict(inputTensor) as tf.Tensor;
    const predictionValue = (await prediction.data())[0];
    
    inputTensor.dispose();
    prediction.dispose();

    const confidence = this.calculateConfidence(input.historicalData);
    const factors = this.analyzePredictionFactors(input.features);
    const recommendations = this.generateRecommendations(predictionValue, factors);

    return {
      prediction: predictionValue,
      confidence,
      factors,
      recommendations,
    };
  }

  /**
   * Predicts user behavior
   */
  async predictUserBehavior(features: number[]): Promise<{
    behavior: string;
    probability: number;
    allProbabilities: Record<string, number>;
  }> {
    const model = this.models.get('userBehavior');
    if (!model) throw new Error('User behavior model not loaded');

    const inputTensor = tf.tensor2d([features]);
    const prediction = model.predict(inputTensor) as tf.Tensor;
    const probabilities = await prediction.data();
    
    inputTensor.dispose();
    prediction.dispose();

    const behaviors = ['active', 'moderate', 'passive', 'dormant', 'churned'];
    const maxIndex = probabilities.indexOf(Math.max(...Array.from(probabilities)));

    const allProbabilities: Record<string, number> = {};
    behaviors.forEach((behavior, index) => {
      allProbabilities[behavior] = probabilities[index];
    });

    return {
      behavior: behaviors[maxIndex],
      probability: probabilities[maxIndex],
      allProbabilities,
    };
  }

  /**
   * Detects fraudulent activity
   */
  async detectFraud(features: number[]): Promise<{
    isFraud: boolean;
    confidence: number;
    riskScore: number;
    reasons: string[];
  }> {
    const model = this.models.get('fraudDetection');
    if (!model) throw new Error('Fraud detection model not loaded');

    const inputTensor = tf.tensor2d([features]);
    const prediction = model.predict(inputTensor) as tf.Tensor;
    const fraudProbability = (await prediction.data())[0];
    
    inputTensor.dispose();
    prediction.dispose();

    const isFraud = fraudProbability > 0.5;
    const riskScore = fraudProbability * 100;
    const reasons = this.analyzeFraudReasons(features, fraudProbability);

    return {
      isFraud,
      confidence: Math.abs(fraudProbability - 0.5) * 2,
      riskScore,
      reasons,
    };
  }

  /**
   * Generates recommendations for a user
   */
  async generateUserRecommendations(features: number[]): Promise<{
    recommendations: string[];
    scores: Record<string, number>;
  }> {
    const model = this.models.get('recommendation');
    if (!model) throw new Error('Recommendation model not loaded');

    const inputTensor = tf.tensor2d([features]);
    const prediction = model.predict(inputTensor) as tf.Tensor;
    const scores = await prediction.data();
    
    inputTensor.dispose();
    prediction.dispose();

    const categories = [
      'renewable_energy',
      'public_transport',
      'recycling',
      'tree_planting',
      'energy_efficiency',
      'water_conservation',
      'sustainable_food',
      'carbon_offset',
      'education',
      'community_action',
    ];

    const scoresMap: Record<string, number> = {};
    const recommendations: string[] = [];

    categories.forEach((category, index) => {
      scoresMap[category] = scores[index];
    });

    // Sort by score and get top 5
    const sortedCategories = categories
      .map((cat, idx) => ({ category: cat, score: scores[idx] }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map((item) => item.category);

    return {
      recommendations: sortedCategories,
      scores: scoresMap,
    };
  }

  /**
   * Trains a model with new data
   */
  async trainModel(
    modelName: string,
    trainingData: TrainingData,
    epochs: number = 50
  ): Promise<ModelMetrics> {
    const model = this.models.get(modelName);
    if (!model) throw new Error(`Model ${modelName} not found`);

    const inputTensor = tf.tensor2d(trainingData.inputs);
    const outputTensor = tf.tensor2d(trainingData.outputs);

    const history = await model.fit(inputTensor, outputTensor, {
      epochs,
      validationSplit: trainingData.validationSplit,
      callbacks: {
        onEpochEnd: (epoch, logs) => {
          this.emit('training:progress', {
            modelName,
            epoch,
            logs,
          });
        },
      },
    });

    inputTensor.dispose();
    outputTensor.dispose();

    this.trainingHistory.set(modelName, history.history);

    // Save the trained model
    await this.saveModel(modelName, model);

    const metrics = this.calculateMetrics(history);
    this.emit('training:complete', { modelName, metrics });

    return metrics;
  }

  /**
   * Evaluates a model
   */
  async evaluateModel(
    modelName: string,
    testData: { inputs: number[][]; outputs: number[][] }
  ): Promise<ModelMetrics> {
    const model = this.models.get(modelName);
    if (!model) throw new Error(`Model ${modelName} not found`);

    const inputTensor = tf.tensor2d(testData.inputs);
    const outputTensor = tf.tensor2d(testData.outputs);

    const evaluation = model.evaluate(inputTensor, outputTensor) as tf.Tensor[];
    const loss = (await evaluation[0].data())[0];
    const accuracy = evaluation.length > 1 ? (await evaluation[1].data())[0] : 0;

    inputTensor.dispose();
    outputTensor.dispose();
    evaluation.forEach((tensor) => tensor.dispose());

    return {
      accuracy,
      precision: 0,
      recall: 0,
      f1Score: 0,
      loss,
    };
  }

  /**
   * Saves a model to disk
   */
  private async saveModel(name: string, model: tf.LayersModel): Promise<void> {
    try {
      await model.save(`file://./models/${name}`);
      console.log(`Model ${name} saved successfully`);
    } catch (error) {
      console.error(`Failed to save model ${name}:`, error);
    }
  }

  /**
   * Calculates confidence score
   */
  private calculateConfidence(historicalData: number[]): number {
    const variance = this.calculateVariance(historicalData);
    const trend = this.calculateTrend(historicalData);
    
    // Lower variance and consistent trend = higher confidence
    const varianceScore = Math.max(0, 1 - variance / 100);
    const trendScore = Math.abs(trend) > 0.1 ? 0.8 : 0.5;
    
    return (varianceScore * 0.6 + trendScore * 0.4) * 100;
  }

  /**
   * Calculates variance
   */
  private calculateVariance(data: number[]): number {
    const mean = data.reduce((sum, val) => sum + val, 0) / data.length;
    const squaredDiffs = data.map((val) => Math.pow(val - mean, 2));
    return squaredDiffs.reduce((sum, val) => sum + val, 0) / data.length;
  }

  /**
   * Calculates trend
   */
  private calculateTrend(data: number[]): number {
    if (data.length < 2) return 0;
    
    const firstHalf = data.slice(0, Math.floor(data.length / 2));
    const secondHalf = data.slice(Math.floor(data.length / 2));
    
    const firstAvg = firstHalf.reduce((sum, val) => sum + val, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, val) => sum + val, 0) / secondHalf.length;
    
    return (secondAvg - firstAvg) / firstAvg;
  }

  /**
   * Analyzes prediction factors
   */
  private analyzePredictionFactors(features: Record<string, number>): Record<string, number> {
    const factors: Record<string, number> = {};
    
    for (const [key, value] of Object.entries(features)) {
      factors[key] = this.normalizeFeatureImpact(value);
    }
    
    return factors;
  }

  /**
   * Normalizes feature impact
   */
  private normalizeFeatureImpact(value: number): number {
    return Math.min(Math.max(value / 100, 0), 1);
  }

  /**
   * Generates recommendations based on prediction
   */
  private generateRecommendations(prediction: number, factors: Record<string, number>): string[] {
    const recommendations: string[] = [];
    
    if (prediction < 50) {
      recommendations.push('Increase your daily carbon-reducing activities');
      recommendations.push('Consider using public transportation more frequently');
    } else if (prediction < 100) {
      recommendations.push('You\'re on track! Keep up the good work');
      recommendations.push('Try to maintain your current habits');
    } else {
      recommendations.push('Excellent progress! You\'re exceeding expectations');
      recommendations.push('Share your success with the community');
    }
    
    // Add factor-specific recommendations
    for (const [factor, impact] of Object.entries(factors)) {
      if (impact < 0.3) {
        recommendations.push(`Focus more on ${factor.replace('_', ' ')}`);
      }
    }
    
    return recommendations.slice(0, 5);
  }

  /**
   * Analyzes fraud reasons
   */
  private analyzeFraudReasons(features: number[], probability: number): string[] {
    const reasons: string[] = [];
    
    if (probability > 0.7) {
      reasons.push('High risk pattern detected');
    }
    
    if (features[0] > 100) {
      reasons.push('Unusual transaction amount');
    }
    
    if (features[1] < 0.1) {
      reasons.push('Low account age');
    }
    
    if (features[2] > 10) {
      reasons.push('High frequency of transactions');
    }
    
    return reasons;
  }

  /**
   * Calculates model metrics from training history
   */
  private calculateMetrics(history: any): ModelMetrics {
    const lastEpoch = history.history;
    const keys = Object.keys(lastEpoch);
    
    return {
      accuracy: lastEpoch.acc?.[lastEpoch.acc.length - 1] || 0,
      precision: lastEpoch.precision?.[lastEpoch.precision.length - 1] || 0,
      recall: lastEpoch.recall?.[lastEpoch.recall.length - 1] || 0,
      f1Score: 0,
      loss: lastEpoch.loss?.[lastEpoch.loss.length - 1] || 0,
    };
  }

  /**
   * Gets training history for a model
   */
  getTrainingHistory(modelName: string): any[] {
    return this.trainingHistory.get(modelName) || [];
  }

  /**
   * Cleans up resources
   */
  async cleanup(): Promise<void> {
    for (const [name, model] of this.models.entries()) {
      model.dispose();
      console.log(`Disposed model: ${name}`);
    }
    this.models.clear();
    this.isInitialized = false;
  }
}

export default new MachineLearningService();
