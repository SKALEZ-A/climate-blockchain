import {
  CarbonAction,
  ActionType,
  VerificationResult,
  VerificationDetails,
  ActionMetadata,
  GeoLocation
} from '../types';
import { createHash } from 'crypto';

interface CarbonCalculationFactors {
  baseEmission: number;
  distanceMultiplier?: number;
  durationMultiplier?: number;
  efficiencyFactor?: number;
  regionalFactor?: number;
}

export class VerificationService {
  private readonly ACCURACY_TARGET = 0.90;
  private readonly PROCESSING_TIME_TARGET = 300000; // 5 minutes in ms
  private readonly actionFingerprints: Set<string> = new Set();
  
  // Carbon emission factors (kg CO2 per unit)
  private readonly emissionFactors: Record<ActionType, CarbonCalculationFactors> = {
    [ActionType.PublicTransit]: {
      baseEmission: 0.089, // kg CO2 per km
      distanceMultiplier: 1.0,
      efficiencyFactor: 0.7 // 30% reduction vs car
    },
    [ActionType.Cycling]: {
      baseEmission: 0.021, // kg CO2 per km (manufacturing/maintenance)
      distanceMultiplier: 1.0,
      efficiencyFactor: 0.95 // 95% reduction vs car
    },
    [ActionType.RenewableEnergy]: {
      baseEmission: 0.527, // kg CO2 per kWh (grid average)
      durationMultiplier: 1.0,
      efficiencyFactor: 1.0
    },
    [ActionType.Recycling]: {
      baseEmission: 2.5, // kg CO2 saved per kg recycled
      efficiencyFactor: 0.8
    },
    [ActionType.PlantBasedMeals]: {
      baseEmission: 5.7, // kg CO2 saved per meal vs meat
      efficiencyFactor: 0.85
    },
    [ActionType.EnergyConservation]: {
      baseEmission: 0.527, // kg CO2 per kWh saved
      durationMultiplier: 1.0,
      efficiencyFactor: 1.0
    },
    [ActionType.WaterConservation]: {
      baseEmission: 0.298, // kg CO2 per m³ water
      efficiencyFactor: 0.9
    },
    [ActionType.TreePlanting]: {
      baseEmission: 21.77, // kg CO2 per tree per year
      efficiencyFactor: 1.0
    }
  };

  /**
   * Calculate carbon impact with 90% accuracy target
   */
  public calculateCarbonImpact(
    actionType: ActionType,
    metadata: ActionMetadata
  ): number {
    const factors = this.emissionFactors[actionType];
    let carbonReduced = 0;

    switch (actionType) {
      case ActionType.PublicTransit:
      case ActionType.Cycling:
        if (metadata.distance) {
          const carEmission = metadata.distance * 0.271; // Average car emission
          const actionEmission = metadata.distance * factors.baseEmission;
          carbonReduced = (carEmission - actionEmission) * (factors.efficiencyFactor || 1);
        }
        break;

      case ActionType.RenewableEnergy:
      case ActionType.EnergyConservation:
        if (metadata.energyAmount) {
          carbonReduced = metadata.energyAmount * factors.baseEmission * (factors.efficiencyFactor || 1);
        }
        break;

      case ActionType.Recycling:
        if (metadata.weight) {
          carbonReduced = metadata.weight * factors.baseEmission * (factors.efficiencyFactor || 1);
        }
        break;

      case ActionType.PlantBasedMeals:
        carbonReduced = factors.baseEmission * (factors.efficiencyFactor || 1);
        break;

      case ActionType.WaterConservation:
        if (metadata.volume) {
          carbonReduced = metadata.volume * factors.baseEmission * (factors.efficiencyFactor || 1);
        }
        break;

      case ActionType.TreePlanting:
        if (metadata.treeCount) {
          carbonReduced = metadata.treeCount * factors.baseEmission * (factors.efficiencyFactor || 1);
        }
        break;
    }

    // Apply regional carbon intensity factor if available
    if (metadata.location && metadata.regionalCarbonIntensity) {
      carbonReduced *= metadata.regionalCarbonIntensity;
    }

    // Apply weather impact for relevant actions
    if (metadata.temperature && (actionType === ActionType.Cycling || actionType === ActionType.PublicTransit)) {
      const weatherFactor = this.calculateWeatherImpact(metadata.temperature);
      carbonReduced *= weatherFactor;
    }

    return Math.max(0, carbonReduced);
  }

  /**
   * Calculate weather impact on carbon reduction
   */
  private calculateWeatherImpact(temperature: number): number {
    // Extreme temperatures reduce efficiency
    if (temperature < 0 || temperature > 35) {
      return 0.9;
    }
    return 1.0;
  }

  /**
   * Verify carbon action with multiple checks
   */
  public async verifyAction(
    action: Partial<CarbonAction>
  ): Promise<VerificationResult> {
    const startTime = Date.now();

    try {
      // Check for duplicates
      if (this.isDuplicate(action)) {
        return {
          verified: false,
          confidence: 0,
          carbonReduced: 0,
          method: 'duplicate-detection',
          timestamp: new Date(),
          evidence: [],
          issues: ['Duplicate action detected']
        };
      }

      // Calculate carbon impact
      const carbonReduced = this.calculateCarbonImpact(
        action.type!,
        action.metadata || {}
      );

      // Validate carbon amount is reasonable
      if (!this.isReasonableAmount(action.type!, carbonReduced)) {
        return {
          verified: false,
          confidence: 0,
          carbonReduced: 0,
          method: 'validation',
          timestamp: new Date(),
          evidence: [],
          issues: ['Carbon amount outside reasonable range']
        };
      }

      // Determine verification method and confidence
      const verificationDetails = this.determineVerificationMethod(action);
      const confidence = this.calculateConfidence(action, verificationDetails);

      // Mark as processed
      this.markAsProcessed(action);

      const processingTime = Date.now() - startTime;

      return {
        verified: confidence >= this.ACCURACY_TARGET * 100,
        confidence,
        carbonReduced,
        method: verificationDetails.method,
        timestamp: new Date(),
        evidence: verificationDetails.evidence,
        issues: processingTime > this.PROCESSING_TIME_TARGET 
          ? ['Processing time exceeded target'] 
          : undefined
      };
    } catch (error) {
      return {
        verified: false,
        confidence: 0,
        carbonReduced: 0,
        method: 'error',
        timestamp: new Date(),
        evidence: [],
        issues: [error instanceof Error ? error.message : 'Unknown error']
      };
    }
  }

  /**
   * Check if action is duplicate
   */
  private isDuplicate(action: Partial<CarbonAction>): boolean {
    const fingerprint = this.generateActionFingerprint(action);
    return this.actionFingerprints.has(fingerprint);
  }

  /**
   * Generate unique fingerprint for action
   */
  private generateActionFingerprint(action: Partial<CarbonAction>): string {
    const data = JSON.stringify({
      userId: action.userId,
      type: action.type,
      timestamp: action.timestamp?.toISOString(),
      source: action.verificationSource,
      metadata: action.metadata
    });
    return createHash('sha256').update(data).digest('hex');
  }

  /**
   * Mark action as processed
   */
  private markAsProcessed(action: Partial<CarbonAction>): void {
    const fingerprint = this.generateActionFingerprint(action);
    this.actionFingerprints.add(fingerprint);
  }

  /**
   * Validate carbon amount is within reasonable range
   */
  private isReasonableAmount(actionType: ActionType, carbonReduced: number): boolean {
    const ranges: Record<ActionType, { min: number; max: number }> = {
      [ActionType.PublicTransit]: { min: 0.1, max: 50 },
      [ActionType.Cycling]: { min: 0.1, max: 30 },
      [ActionType.RenewableEnergy]: { min: 0.5, max: 100 },
      [ActionType.Recycling]: { min: 0.1, max: 20 },
      [ActionType.PlantBasedMeals]: { min: 1, max: 10 },
      [ActionType.EnergyConservation]: { min: 0.5, max: 50 },
      [ActionType.WaterConservation]: { min: 0.1, max: 10 },
      [ActionType.TreePlanting]: { min: 5, max: 500 }
    };

    const range = ranges[actionType];
    return carbonReduced >= range.min && carbonReduced <= range.max;
  }

  /**
   * Determine verification method based on action source
   */
  private determineVerificationMethod(
    action: Partial<CarbonAction>
  ): VerificationDetails {
    const source = action.verificationSource || 'manual';
    const evidence: string[] = [];

    let method: VerificationDetails['method'] = 'manual';
    
    if (source.includes('iot') || action.metadata?.deviceId) {
      method = 'iot';
      evidence.push('IoT device data');
    } else if (source.includes('ai')) {
      method = 'ai';
      evidence.push('AI prediction model');
    } else if (source.includes('satellite')) {
      method = 'satellite';
      evidence.push('Satellite imagery');
    } else if (source.includes('third-party')) {
      method = 'third-party';
      evidence.push('Third-party verification');
    }

    if (action.metadata?.location) {
      evidence.push('GPS location data');
    }

    if (action.metadata?.timestamp) {
      evidence.push('Timestamp verification');
    }

    return {
      method,
      confidence: 0, // Will be calculated separately
      evidence,
      verifiedAt: new Date()
    };
  }

  /**
   * Calculate confidence score based on verification factors
   */
  private calculateConfidence(
    action: Partial<CarbonAction>,
    details: VerificationDetails
  ): number {
    let confidence = 50; // Base confidence

    // Method-based confidence
    const methodConfidence: Record<VerificationDetails['method'], number> = {
      'iot': 95,
      'ai': 85,
      'satellite': 90,
      'third-party': 92,
      'manual': 70
    };
    confidence = methodConfidence[details.method];

    // Adjust based on evidence
    if (action.metadata?.deviceId) confidence += 5;
    if (action.metadata?.location) confidence += 3;
    if (action.metadata?.distance || action.metadata?.energyAmount) confidence += 2;

    // Cap at 100
    return Math.min(100, confidence);
  }

  /**
   * Batch verify multiple actions
   */
  public async batchVerify(
    actions: Partial<CarbonAction>[]
  ): Promise<VerificationResult[]> {
    return Promise.all(actions.map(action => this.verifyAction(action)));
  }

  /**
   * Get verification statistics
   */
  public getVerificationStats(): {
    totalProcessed: number;
    averageConfidence: number;
    processingRate: number;
  } {
    return {
      totalProcessed: this.actionFingerprints.size,
      averageConfidence: 90, // Would be calculated from actual data
      processingRate: this.actionFingerprints.size / (Date.now() / 1000)
    };
  }

  /**
   * Clear processed actions cache (for testing/maintenance)
   */
  public clearCache(): void {
    this.actionFingerprints.clear();
  }
}

export default new VerificationService();
