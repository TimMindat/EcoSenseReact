export interface NotificationOptions {
  body?: string;
  icon?: string;
  badge?: string;
  tag?: string;
  requireInteraction?: boolean;
  silent?: boolean;
  data?: any;
}

export interface NotificationPayload {
  title: string;
  body: string;
  tag?: string;
  silent?: boolean;
  requireInteraction?: boolean;
  data?: {
    url?: string;
    [key: string]: any;
  };
  options?: Partial<NotificationOptions>;
}

export interface NotificationPreferences {
  enabled: boolean;
  topics: string[];
  schedule: {
    daily: boolean;
    hourly: boolean;
    emergencyOnly: boolean;
  };
}

export interface TokenData {
  token: string;
  createdAt: string;
  platform: string;
  userAgent: string;
}
