export enum AppView {
  DASHBOARD = 'DASHBOARD',
  SYMPTOM_CHECKER = 'SYMPTOM_CHECKER',
  VITALS = 'VITALS',
  REMINDERS = 'REMINDERS',
  WELLNESS = 'WELLNESS',
  PROFILE = 'PROFILE'
}

export interface UserProfile {
  name: string;
  age: number;
  gender: string;
  bloodType: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  conditions: string[];
}

export interface VitalRecord {
  id: string;
  type: 'temperature' | 'heartRate' | 'bloodPressure' | 'bloodSugar' | 'weight';
  value: number; // For BP, we might store systolic, need logic for diastolic or separate
  value2?: number; // Diastolic for BP
  unit: string;
  timestamp: number;
}

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  time: string; // HH:MM format
  taken: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface WellnessTip {
  title: string;
  description: string;
  category: 'diet' | 'sleep' | 'stress' | 'general';
}