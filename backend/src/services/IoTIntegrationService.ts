import {
  Device,
  DeviceType,
  DeviceData,
  CarbonAction,
  ActionType,
  ActionMetadata
} from '../types';
import axios, { AxiosInstance } from 'axios';

interface DeviceCredentials {
  apiKey?: string;
  accessToken?: string;
  refreshToken?: string;
  username?: string;
  password?: string;
  deviceId?: string;
  [key: string]: any;
}

interface DeviceConnection {
  device: Device;
  client: AxiosInstance;
  lastSync: Date;
  retryCount: number;
}

export class IoTIntegrationService {
  private readonly MAX_RETRIES = 3;
  private readonly RETRY_DELAY = 2000; // 2 seconds
  private connections: Map<string, DeviceConnection> = new Map();

  // Supported device types and their API configurations
  private readonly deviceConfigs: Record<DeviceType, {
    baseUrl: string;
    authMethod: 'apiKey' | 'oauth' | 'basic';
    dataEndpoint: string;
  }> = {
    [DeviceType.SmartHome]: {
      baseUrl: 'https://api.smarthome.example.com',
      authMethod: 'oauth',
      dataEndpoint: '/v1/devices/{deviceId}/data'
    },
    [DeviceType.EVCharger]: {
      baseUrl: 'https://api.evcharger.example.com',
      authMethod: 'apiKey',
      dataEndpoint: '/v2/charging-sessions'
    },
    [DeviceType.TransitCard]: {
      baseUrl: 'https://api.transit.example.com',
      authMethod: 'oauth',
      dataEndpoint: '/v1/trips'
    },
    [DeviceType.SmartMeter]: {
      baseUrl: 'https://api.smartmeter.example.com',
      authMethod: 'oauth',
      dataEndpoint: '/v1/consumption'
    },
    [DeviceType.FitnessTracker]: {
      baseUrl: 'https://api.fitness.example.com',
      authMethod: 'oauth',
      dataEndpoint: '/v1/activities'
    },
    [DeviceType.SolarPanel]: {
      baseUrl: 'https://api.solar.example.com',
      authMethod: 'apiKey',
      dataEndpoint: '/v1/production'
    },
    [DeviceType.SmartThermostat]: {
      baseUrl: 'https://api.thermostat.example.com',
      authMethod: 'oauth',
      dataEndpoint: '/v1/energy-usage'
    },
    [DeviceType.WaterMeter]: {
      baseUrl: 'https://api.watermeter.example.com',
      authMethod: 'apiKey',
      dataEndpoint: '/v1/usage'
    }
  };

  /**
   * Connect to IoT device with retry logic
   */
  public async connectDevice(
    deviceType: DeviceType,
    credentials: DeviceCredentials,
    userId: string
  ): Promise<Device> {
    const config = this.deviceConfigs[deviceType];
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
      try {
        // Create axios client with authentication
        const client = this.createAuthenticatedClient(config, credentials);

        // Test connection
        await this.testConnection(client, config);

        // Create device record
        const device: Device = {
          id: this.generateDeviceId(),
          userId,
          type: deviceType,
          name: credentials.deviceName || this.getDefaultDeviceName(deviceType),
          manufacturer: credentials.manufacturer,
          model: credentials.model,
          credentials: this.encryptCredentials(credentials),
          isActive: true,
          lastSync: new Date(),
          connectedAt: new Date(),
          metadata: {}
        };

        // Store connection
        this.connections.set(device.id, {
          device,
          client,
          lastSync: new Date(),
          retryCount: 0
        });

        return device;
      } catch (error) {
        lastError = error as Error;
        console.error(`Connection attempt ${attempt} failed:`, error);

        if (attempt < this.MAX_RETRIES) {
          await this.delay(this.RETRY_DELAY * attempt);
        }
      }
    }

    throw new Error(
      `Failed to connect device after ${this.MAX_RETRIES} attempts: ${lastError?.message}`
    );
  }

  /**
   * Fetch data from connected device
   */
  public async fetchDeviceData(
    deviceId: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<DeviceData[]> {
    const connection = this.connections.get(deviceId);
    if (!connection) {
      throw new Error('Device not connected');
    }

    const config = this.deviceConfigs[connection.device.type];
    const endpoint = config.dataEndpoint.replace('{deviceId}', deviceId);

    try {
      const response = await connection.client.get(endpoint, {
        params: {
          start: startDate?.toISOString(),
          end: endDate?.toISOString()
        }
      });

      const rawData = response.data;
      const parsedData = this.parseDeviceData(
        connection.device.type,
        rawData
      );

      connection.lastSync = new Date();
      connection.retryCount = 0;

      return parsedData;
    } catch (error) {
      connection.retryCount++;
      
      if (connection.retryCount >= this.MAX_RETRIES) {
        connection.device.isActive = false;
        throw new Error(`Device ${deviceId} failed after ${this.MAX_RETRIES} retries`);
      }

      throw error;
    }
  }

  /**
   * Parse device-specific data into standard format
   */
  private parseDeviceData(
    deviceType: DeviceType,
    rawData: any
  ): DeviceData[] {
    const parsers: Record<DeviceType, (data: any) => DeviceData[]> = {
      [DeviceType.SmartHome]: this.parseSmartHomeData.bind(this),
      [DeviceType.EVCharger]: this.parseEVChargerData.bind(this),
      [DeviceType.TransitCard]: this.parseTransitCardData.bind(this),
      [DeviceType.SmartMeter]: this.parseSmartMeterData.bind(this),
      [DeviceType.FitnessTracker]: this.parseFitnessTrackerData.bind(this),
      [DeviceType.SolarPanel]: this.parseSolarPanelData.bind(this),
      [DeviceType.SmartThermostat]: this.parseSmartThermostatData.bind(this),
      [DeviceType.WaterMeter]: this.parseWaterMeterData.bind(this)
    };

    return parsers[deviceType](rawData);
  }

  /**
   * Transform device data into carbon actions
   */
  public async transformToActions(
    deviceData: DeviceData[],
    userId: string
  ): Promise<Partial<CarbonAction>[]> {
    const actions: Partial<CarbonAction>[] = [];

    for (const data of deviceData) {
      const action = this.createActionFromDeviceData(data, userId);
      if (action) {
        actions.push(action);
      }
    }

    return actions;
  }

  /**
   * Create carbon action from device data
   */
  private createActionFromDeviceData(
    data: DeviceData,
    userId: string
  ): Partial<CarbonAction> | null {
    const actionMapping: Partial<Record<string, ActionType>> = {
      'transit': ActionType.PublicTransit,
      'cycling': ActionType.Cycling,
      'solar': ActionType.RenewableEnergy,
      'energy-saved': ActionType.EnergyConservation,
      'water-saved': ActionType.WaterConservation
    };

    const actionType = actionMapping[data.dataType];
    if (!actionType) return null;

    const metadata: ActionMetadata = {
      deviceId: data.deviceId,
      ...data.values
    };

    return {
      userId,
      type: actionType,
      timestamp: data.timestamp,
      verificationSource: `iot-${data.deviceId}`,
      verified: false,
      metadata
    };
  }

  /**
   * Disconnect device
   */
  public async disconnectDevice(deviceId: string): Promise<void> {
    const connection = this.connections.get(deviceId);
    if (connection) {
      connection.device.isActive = false;
      this.connections.delete(deviceId);
    }
  }

  /**
   * Get all connected devices for user
   */
  public getConnectedDevices(userId: string): Device[] {
    return Array.from(this.connections.values())
      .map(conn => conn.device)
      .filter(device => device.userId === userId && device.isActive);
  }

  /**
   * Sync all devices for user
   */
  public async syncAllDevices(userId: string): Promise<DeviceData[]> {
    const devices = this.getConnectedDevices(userId);
    const allData: DeviceData[] = [];

    for (const device of devices) {
      try {
        const data = await this.fetchDeviceData(device.id);
        allData.push(...data);
      } catch (error) {
        console.error(`Failed to sync device ${device.id}:`, error);
      }
    }

    return allData;
  }

  // Device-specific parsers
  private parseSmartHomeData(rawData: any): DeviceData[] {
    return rawData.readings?.map((reading: any) => ({
      deviceId: rawData.deviceId,
      timestamp: new Date(reading.timestamp),
      dataType: 'energy-saved',
      values: {
        energyAmount: reading.energySaved,
        duration: reading.duration
      },
      rawData: reading
    })) || [];
  }

  private parseEVChargerData(rawData: any): DeviceData[] {
    return rawData.sessions?.map((session: any) => ({
      deviceId: rawData.deviceId,
      timestamp: new Date(session.startTime),
      dataType: 'ev-charging',
      values: {
        energyAmount: session.energyDelivered,
        duration: session.duration,
        cost: session.cost
      },
      rawData: session
    })) || [];
  }

  private parseTransitCardData(rawData: any): DeviceData[] {
    return rawData.trips?.map((trip: any) => ({
      deviceId: rawData.cardId,
      timestamp: new Date(trip.timestamp),
      dataType: 'transit',
      values: {
        distance: trip.distance,
        duration: trip.duration,
        route: trip.route
      },
      rawData: trip
    })) || [];
  }

  private parseSmartMeterData(rawData: any): DeviceData[] {
    return rawData.readings?.map((reading: any) => ({
      deviceId: rawData.meterId,
      timestamp: new Date(reading.timestamp),
      dataType: 'energy-consumption',
      values: {
        energyAmount: reading.consumption,
        cost: reading.cost
      },
      rawData: reading
    })) || [];
  }

  private parseFitnessTrackerData(rawData: any): DeviceData[] {
    return rawData.activities?.map((activity: any) => ({
      deviceId: rawData.deviceId,
      timestamp: new Date(activity.startTime),
      dataType: activity.type === 'cycling' ? 'cycling' : 'walking',
      values: {
        distance: activity.distance,
        duration: activity.duration,
        calories: activity.calories
      },
      rawData: activity
    })) || [];
  }

  private parseSolarPanelData(rawData: any): DeviceData[] {
    return rawData.production?.map((reading: any) => ({
      deviceId: rawData.systemId,
      timestamp: new Date(reading.timestamp),
      dataType: 'solar',
      values: {
        energyAmount: reading.energyProduced,
        efficiency: reading.efficiency
      },
      rawData: reading
    })) || [];
  }

  private parseSmartThermostatData(rawData: any): DeviceData[] {
    return rawData.readings?.map((reading: any) => ({
      deviceId: rawData.deviceId,
      timestamp: new Date(reading.timestamp),
      dataType: 'energy-saved',
      values: {
        energyAmount: reading.energySaved,
        temperature: reading.temperature
      },
      rawData: reading
    })) || [];
  }

  private parseWaterMeterData(rawData: any): DeviceData[] {
    return rawData.readings?.map((reading: any) => ({
      deviceId: rawData.meterId,
      timestamp: new Date(reading.timestamp),
      dataType: 'water-saved',
      values: {
        volume: reading.volumeSaved,
        cost: reading.cost
      },
      rawData: reading
    })) || [];
  }

  // Helper methods
  private createAuthenticatedClient(
    config: any,
    credentials: DeviceCredentials
  ): AxiosInstance {
    const headers: Record<string, string> = {};

    if (config.authMethod === 'apiKey' && credentials.apiKey) {
      headers['X-API-Key'] = credentials.apiKey;
    } else if (config.authMethod === 'oauth' && credentials.accessToken) {
      headers['Authorization'] = `Bearer ${credentials.accessToken}`;
    }

    return axios.create({
      baseURL: config.baseUrl,
      headers,
      timeout: 10000
    });
  }

  private async testConnection(client: AxiosInstance, config: any): Promise<void> {
    await client.get('/health');
  }

  private generateDeviceId(): string {
    return `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private getDefaultDeviceName(deviceType: DeviceType): string {
    const names: Record<DeviceType, string> = {
      [DeviceType.SmartHome]: 'Smart Home System',
      [DeviceType.EVCharger]: 'EV Charger',
      [DeviceType.TransitCard]: 'Transit Card',
      [DeviceType.SmartMeter]: 'Smart Meter',
      [DeviceType.FitnessTracker]: 'Fitness Tracker',
      [DeviceType.SolarPanel]: 'Solar Panel System',
      [DeviceType.SmartThermostat]: 'Smart Thermostat',
      [DeviceType.WaterMeter]: 'Water Meter'
    };
    return names[deviceType];
  }

  private encryptCredentials(credentials: DeviceCredentials): Record<string, any> {
    // In production, use proper encryption
    return { ...credentials, encrypted: true };
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default new IoTIntegrationService();
