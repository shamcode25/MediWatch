export interface AppSettings {
  realtime_enabled: boolean;
  critical_alert_sound: boolean;
  theme: 'light' | 'dark';
  default_ward: string;
  default_time_range: string;
}
