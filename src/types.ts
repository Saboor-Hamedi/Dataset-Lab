/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Annotation {
  id: string;
  box_2d: [number, number, number, number]; // [ymin, xmin, ymax, xmax] normalized (0 to 100)
  label: string;
  confidence?: number;
}

export type DatasetSplit = "train" | "valid" | "test";

export interface DatasetImage {
  id: string;
  name: string;
  url: string; // Base64 or object URL or placeholder
  split: DatasetSplit;
  annotations: Annotation[];
  category: string;
  width?: number;
  height?: number;
  folder?: string; // Virtual folder path, e.g. "captured/2026-07-20_17-35-04"
  timestamp?: string; // Captured ISO date or label modified date
}

export interface TrainingConfig {
  modelName: string;
  epochs: number;
  batchSize: number;
  learningRate: number;
  optimizer: string;
  augmentations: {
    horizontalFlip: boolean;
    verticalFlip: boolean;
    rotation90: boolean;
    randomCrop: boolean;
    blur: boolean;
    brightnessContrast: boolean;
    grayscale: boolean;
  };
}

export interface TrainingEpochMetrics {
  epoch: number;
  loss: number;
  valLoss: number;
  mAP: number;
  precision: number;
  recall: number;
}

export interface TrainingResult {
  metrics: TrainingEpochMetrics[];
  finalPrecision: number;
  finalRecall: number;
  finalmAP: number;
  confusionMatrix: { [actual: string]: { [predicted: string]: number } };
  completed: boolean;
}

export interface DatasetCategory {
  id: string;
  name: string;
  description: string;
  defaultClasses: string[];
  sampleImages: Array<{
    name: string;
    url: string;
    annotations: Array<{
      box_2d: [number, number, number, number];
      label: string;
    }>;
  }>;
}
