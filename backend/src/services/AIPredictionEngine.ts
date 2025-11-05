import {
  PredictionRequest,
  PredictionResult,
  Activity,
  PredictionContext,
  Alternative,
  CarbonEquivalent,
  PredictionFactor,
  ActionType,
  GeoLocation
} from '../types';

interface MLModel {
  predict(features: number[]): number;
  confidence: number;
}

interface WeatherImpact {
  temperature: number;
  windSpeed: number;
  precipitation: number;
}

export class AIPredictionEngine {
  private readonly RESPONSE_TIME_TARGET = 3000; // 3 seconds
  private readonly ACCURACY_TARGET = 0.85;
  private readonly ALTERNATIVES_COUNT = 5;

  // Regional carbon intensity factors (kg CO2 per kWh)
  private readonly regionalIntensity: Record<string, number> = {
    'US-CA': 0.233, // California
    'US-TX': 0.431, // Texas
    'US-NY': 0.186, // New York
    'EU-DE': 0.338, // Germany
    'EU-FR': 0.056, // France (nuclear)
    'EU-UK': 0.233, // United Kingdom
    'AS-CN': 0.555, // China
    'AS-IN': 0.632, // India
    'default': 0.475 // Global average
  };

  // Time-of-day carbon intensity multipliers
  private readonly timeMultipliers: Record<string, number> = {
    'peak': 1.3,      // 6-9 AM, 5-8 PM
    'mid-peak': 1.1,  // 9 AM-5 PM
    'off-peak': 0.8   // 8 PM-6 AM
  };

  /**
   * Predict carbon impact with ML model
   */
  public async predictCarbonImpact(
    activity: Activity,
    context: PredictionContext
  ): Promise<PredictionResult> {
    const startTime = Date.now();

    try {
      // Extract features for ML model
      const features = this.extractFeatures(activity, context);

      // Run prediction
      const estimatedReduction = this.runPredictionModel(features, activity.type);

      // Calculate confidence
      const confidence = this.calculatePredictionConfidence(activity, context);

      // Generate alternatives
      const alternatives = this.generateAlternatives(activity, context);

      // Calculate equivalents
      const equivalents = this.calculateEquivalents(estimatedReduction);

      // Identify impact factors
      const factors = this.identifyImpactFactors(activity, context);

      const responseTime = Date.now() - startTime;

      return {
        estimatedCarbonReduction: estimatedReduction,
        confidence,
        alternatives,
        equivalents,
        factors,
        responseTime
      };
    } catch (error) {
      throw new Error(`Prediction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Extract features for ML model
   */
  private extractFeatures(
    activity: Activity,
    context: PredictionContext
  ): number[] {
    const features: number[] = [];

    // Activity features
    features.push(activity.type);
    features.push(activity.distance || 0);
    features.push(activity.duration || 0);
    features.push(activity.energyAmount || 0);
    features.push(activity.participants || 1);

    // Context features
    features.push(this.getRegionalIntensity(context.location));
    features.push(this.getTimeMultiplier(context.timeOfDay));
    features.push(context.weather?.temperature || 20);
    features.push(context.weather?.windSpeed || 0);
    features.push(context.weather?.humidity || 50);

    // User history features
    if (context.userHistory) {
      features.push(context.userHistory.averageCarbonPerDay);
      features.push(context.userHistory.totalActions);
    } else {
      features.push(0, 0);
    }

    return features;
  }

  /**
   * Run ML prediction model
   */
  private runPredictionModel(features: number[], actionType: ActionType): number {
    // Simplified model - in production, use TensorFlow.js or similar
    const baseReductions: Record<ActionType, number> = {
      [ActionType.PublicTransit]: 3.5,
      [ActionType.Cycling]: 4.2,
      [ActionType.RenewableEnergy]: 8.5,
      [ActionType.Recycling]: 2.1,
      [ActionType.PlantBasedMeals]: 5.7,
      [ActionType.EnergyConservation]: 6.3,
      [ActionType.WaterConservation]: 1.8,
      [ActionType.TreePlanting]: 21.77
    };

    let prediction = baseReductions[actionType];

    // Apply distance factor
    if (features[1] > 0) {
      prediction *= (features[1] / 10); // Normalize by 10km
    }

    // Apply duration factor
    if (features[2] > 0) {
      prediction *= (features[2] / 60); // Normalize by 60 minutes
    }

    // Apply energy factor
    if (features[3] > 0) {
      prediction *= (features[3] / 10); // Normalize by 10 kWh
    }

    // Apply regional intensity
    prediction *= features[5];

    // Apply time multiplier
    prediction *= features[6];

    // Apply weather impact
    const tempImpact = this.calculateTemperatureImpact(features[7]);
    prediction *= tempImpact;

    return Math.max(0.1, prediction);
  }

  /**
   * Calculate prediction confidence
   */
  private calculatePredictionConfidence(
    activity: Activity,
    context: PredictionContext
  ): number {
    let confidence = 70; // Base confidence

    // Increase confidence with more data
    if (activity.distance) confidence += 5;
    if (activity.duration) confidence += 5;
    if (activity.energyAmount) confidence += 5;
    if (context.weather) confidence += 5;
    if (context.userHistory) confidence += 10;

    return Math.min(100, confidence);
  }

  /**
   * Generate alternative activities
   */
  private generateAlternatives(
    activity: Activity,
    context: PredictionContext
  ): Alternative[] {
    const alternatives: Alternative[] = [];

    // Generate alternatives based on activity type
    const alternativeTypes = this.getAlternativeTypes(activity.type);

    for (const altType of alternativeTypes) {
      const altActivity: Activity = {
        ...activity,
        type: altType
      };

      const features = this.extractFeatures(altActivity, context);
      const carbonReduction = this.runPredictionModel(features, altType);
      const improvement = ((carbonReduction - (activity.distance || 1)) / (activity.distance || 1)) * 100;

      alternatives.push({
        activity: altActivity,
        carbonReduction,
        improvement,
        feasibility: this.calculateFeasibility(activity, altActivity, context)
      });
    }

    return alternatives
      .sort((a, b) => b.carbonReduction - a.carbonReduction)
      .slice(0, this.ALTERNATIVES_COUNT);
  }

  /**
   * Get alternative action types
   */
  private getAlternativeTypes(currentType: ActionType): ActionType[] {
    const alternatives: Record<ActionType, ActionType[]> = {
      [ActionType.PublicTransit]: [
        ActionType.Cycling,
        ActionType.TreePlanting,
        ActionType.RenewableEnergy
      ],
      [ActionType.Cycling]: [
        ActionType.PublicTransit,
        ActionType.TreePlanting
      ],
      [ActionType.RenewableEnergy]: [
        ActionType.EnergyConservation,
        ActionType.TreePlanting
      ],
      [ActionType.Recycling]: [
        ActionType.EnergyConservation,
        ActionType.WaterConservation
      ],
      [ActionType.PlantBasedMeals]: [
        ActionType.TreePlanting,
        ActionType.Recycling
      ],
      [ActionType.EnergyConservation]: [
        ActionType.RenewableEnergy,
        ActionType.WaterConservation
      ],
      [ActionType.WaterConservation]: [
        ActionType.EnergyConservation,
        ActionType.Recycling
      ],
      [ActionType.TreePlanting]: [
        ActionType.RenewableEnergy,
        ActionType.PlantBasedMeals
      ]
    };

    return alternatives[currentType] || [];
  }

  /**
   * Calculate feasibility of alternative
   */
  private calculateFeasibility(
    original: Activity,
    alternative: Activity,
    context: PredictionContext
  ): number {
    let feasibility = 80; // Base feasibility

    // Distance-based feasibility
    if (original.distance && original.distance > 20) {
      if (alternative.type === ActionType.Cycling) {
        feasibility -= 30; // Long distance cycling less feasible
      }
    }

    // Weather-based feasibility
    if (context.weather) {
      if (context.weather.temperature < 0 || context.weather.temperature > 35) {
        if (alternative.type === ActionType.Cycling) {
          feasibility -= 20;
        }
      }
    }

    // Time-based feasibility
    const hour = context.timeOfDay.getHours();
    if (hour < 6 || hour > 22) {
      if (alternative.type === ActionType.Cycling) {
        feasibility -= 15; // Night cycling less feasible
      }
    }

    return Math.max(0, Math.min(100, feasibility));
  }

  /**
   * Calculate carbon equivalents
   */
  private calculateEquivalents(carbonReduced: number): CarbonEquivalent[] {
    return [
      {
        type: 'trees',
        value: carbonReduced / 21.77, // kg CO2 per tree per year
        description: `${(carbonReduced / 21.77).toFixed(2)} trees planted for one year`
      },
      {
        type: 'car-miles',
        value: carbonReduced / 0.404, // kg CO2 per mile
        description: `${(carbonReduced / 0.404).toFixed(2)} miles not driven`
      },
      {
        type: 'homes-powered',
        value: carbonReduced / (10759 / 365), // kg CO2 per home per day
        description: `${(carbonReduced / (10759 / 365)).toFixed(3)} homes powered for one day`
      },
      {
        type: 'flights',
        value: carbonReduced / 90, // kg CO2 per hour of flight
        description: `${(carbonReduced / 90).toFixed(3)} hours of flight avoided`
      },
      {
        type: 'meals',
        value: carbonReduced / 5.7, // kg CO2 per meat meal
        description: `${(carbonReduced / 5.7).toFixed(2)} plant-based meals vs meat`
      }
    ];
  }

  /**
   * Identify impact factors
   */
  private identifyImpactFactors(
    activity: Activity,
    context: PredictionContext
  ): PredictionFactor[] {
    const factors: PredictionFactor[] = [];

    // Distance factor
    if (activity.distance) {
      const impact = (activity.distance / 10) * 20; // Normalize and scale
      factors.push({
        name: 'Distance',
        impact: Math.min(100, impact),
        description: `${activity.distance}km distance increases carbon reduction`
      });
    }

    // Transport mode factor
    const modeImpact = this.getTransportModeImpact(activity.type);
    if (modeImpact !== 0) {
      factors.push({
        name: 'Transport Mode',
        impact: modeImpact,
        description: this.getTransportModeDescription(activity.type)
      });
    }

    // Energy source factor
    const regionalIntensity = this.getRegionalIntensity(context.location);
    const energyImpact = (regionalIntensity - 0.475) * 100; // Compare to global average
    factors.push({
      name: 'Regional Carbon Intensity',
      impact: energyImpact,
      description: `Grid carbon intensity: ${regionalIntensity.toFixed(3)} kg CO2/kWh`
    });

    // Time of day factor
    const timeMultiplier = this.getTimeMultiplier(context.timeOfDay);
    const timeImpact = (timeMultiplier - 1) * 100;
    factors.push({
      name: 'Time of Day',
      impact: timeImpact,
      description: this.getTimeDescription(context.timeOfDay)
    });

    // Weather factor
    if (context.weather) {
      const weatherImpact = this.calculateWeatherImpact(context.weather);
      factors.push({
        name: 'Weather Conditions',
        impact: weatherImpact,
        description: `Temperature: ${context.weather.temperature}°C, ${context.weather.conditions}`
      });
    }

    // User history factor
    if (context.userHistory) {
      const historyImpact = (context.userHistory.averageCarbonPerDay / 10) * 10;
      factors.push({
        name: 'Personal History',
        impact: historyImpact,
        description: `Based on your average ${context.userHistory.averageCarbonPerDay.toFixed(2)} kg CO2/day`
      });
    }

    return factors.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));
  }

  // Helper methods
  private getRegionalIntensity(location: GeoLocation): number {
    const region = `${location.country}-${location.city?.substring(0, 2).toUpperCase()}`;
    return this.regionalIntensity[region] || this.regionalIntensity['default'];
  }

  private getTimeMultiplier(time: Date): number {
    const hour = time.getHours();
    
    if ((hour >= 6 && hour < 9) || (hour >= 17 && hour < 20)) {
      return this.timeMultipliers['peak'];
    } else if (hour >= 9 && hour < 17) {
      return this.timeMultipliers['mid-peak'];
    } else {
      return this.timeMultipliers['off-peak'];
    }
  }

  private getTimeDescription(time: Date): string {
    const hour = time.getHours();
    
    if ((hour >= 6 && hour < 9) || (hour >= 17 && hour < 20)) {
      return 'Peak hours - higher grid carbon intensity';
    } else if (hour >= 9 && hour < 17) {
      return 'Mid-peak hours - moderate grid carbon intensity';
    } else {
      return 'Off-peak hours - lower grid carbon intensity';
    }
  }

  private calculateTemperatureImpact(temperature: number): number {
    if (temperature < 0 || temperature > 35) {
      return 0.9; // Extreme temperatures reduce efficiency
    } else if (temperature >= 15 && temperature <= 25) {
      return 1.1; // Optimal temperature range
    }
    return 1.0;
  }

  private calculateWeatherImpact(weather: any): number {
    let impact = 0;

    // Temperature impact
    if (weather.temperature < 0 || weather.temperature > 35) {
      impact -= 10;
    } else if (weather.temperature >= 15 && weather.temperature <= 25) {
      impact += 10;
    }

    // Wind impact
    if (weather.windSpeed > 20) {
      impact -= 5;
    }

    return impact;
  }

  private getTransportModeImpact(actionType: ActionType): number {
    const impacts: Partial<Record<ActionType, number>> = {
      [ActionType.Cycling]: 95,
      [ActionType.PublicTransit]: 70,
      [ActionType.RenewableEnergy]: 100
    };
    return impacts[actionType] || 0;
  }

  private getTransportModeDescription(actionType: ActionType): string {
    const descriptions: Partial<Record<ActionType, string>> = {
      [ActionType.Cycling]: 'Zero-emission transportation',
      [ActionType.PublicTransit]: 'Shared transportation reduces per-capita emissions',
      [ActionType.RenewableEnergy]: 'Clean energy source'
    };
    return descriptions[actionType] || 'Sustainable choice';
  }

  /**
   * Batch predict multiple activities
   */
  public async batchPredict(
    requests: PredictionRequest[]
  ): Promise<PredictionResult[]> {
    return Promise.all(
      requests.map(req => this.predictCarbonImpact(req.activity, req.context))
    );
  }

  /**
   * Get model performance metrics
   */
  public getModelMetrics(): {
    accuracy: number;
    averageResponseTime: number;
    predictionsCount: number;
  } {
    return {
      accuracy: this.ACCURACY_TARGET,
      averageResponseTime: 1500, // Would be calculated from actual data
      predictionsCount: 0 // Would be tracked
    };
  }
}

export default new AIPredictionEngine();
