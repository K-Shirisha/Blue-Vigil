// Client-side Machine Learning: Logistic Regression + KNN ensemble for water potability prediction

export interface MLModel {
  weights: number[];
  bias: number;
  means: number[];
  stds: number[];
  trainData: number[][];
  trainLabels: number[];
  trained: boolean;
}

const FEATURE_NAMES = [
  "ph", "Hardness", "Solids", "Chloramines", "Sulfate",
  "Conductivity", "Organic_carbon", "Trihalomethanes", "Turbidity"
];

// Default means for imputing missing values (from dataset statistics)
const DEFAULT_MEANS = [7.08, 196.37, 22014.09, 7.12, 333.78, 426.21, 14.28, 66.40, 3.97];

let globalModel: MLModel | null = null;
let trainingPromise: Promise<MLModel> | null = null;

function parseCSV(text: string): { features: number[][]; labels: number[] } {
  const lines = text.trim().split("\n");
  const features: number[][] = [];
  const labels: number[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",");
    if (cols.length < 10) continue;

    const row: number[] = [];
    let valid = true;
    for (let j = 0; j < 9; j++) {
      const val = cols[j].trim();
      if (val === "" || val === "NA" || isNaN(Number(val))) {
        row.push(DEFAULT_MEANS[j]); // Impute missing with mean
      } else {
        row.push(Number(val));
      }
    }
    const label = parseInt(cols[9].trim());
    if (isNaN(label)) continue;

    features.push(row);
    labels.push(label);
  }

  return { features, labels };
}

function computeStats(features: number[][]): { means: number[]; stds: number[] } {
  const n = features.length;
  const d = features[0].length;
  const means = new Array(d).fill(0);
  const stds = new Array(d).fill(0);

  for (const row of features) {
    for (let j = 0; j < d; j++) means[j] += row[j];
  }
  for (let j = 0; j < d; j++) means[j] /= n;

  for (const row of features) {
    for (let j = 0; j < d; j++) stds[j] += (row[j] - means[j]) ** 2;
  }
  for (let j = 0; j < d; j++) stds[j] = Math.sqrt(stds[j] / n) || 1;

  return { means, stds };
}

function normalize(row: number[], means: number[], stds: number[]): number[] {
  return row.map((v, i) => (v - means[i]) / stds[i]);
}

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-Math.max(-500, Math.min(500, z))));
}

function dotProduct(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

// Train Logistic Regression using gradient descent
function trainLogisticRegression(
  features: number[][],
  labels: number[],
  means: number[],
  stds: number[],
  lr = 0.01,
  epochs = 300
): { weights: number[]; bias: number } {
  const n = features.length;
  const d = features[0].length;
  const weights = new Array(d).fill(0);
  let bias = 0;

  // Normalize features
  const normFeatures = features.map(row => normalize(row, means, stds));

  for (let epoch = 0; epoch < epochs; epoch++) {
    const dw = new Array(d).fill(0);
    let db = 0;

    for (let i = 0; i < n; i++) {
      const z = dotProduct(normFeatures[i], weights) + bias;
      const pred = sigmoid(z);
      const error = pred - labels[i];

      for (let j = 0; j < d; j++) {
        dw[j] += error * normFeatures[i][j];
      }
      db += error;
    }

    // L2 regularization
    const lambda = 0.01;
    for (let j = 0; j < d; j++) {
      weights[j] -= lr * (dw[j] / n + lambda * weights[j]);
    }
    bias -= lr * (db / n);
  }

  return { weights, bias };
}

// KNN prediction for ensemble
function knnPredict(
  trainData: number[][],
  trainLabels: number[],
  query: number[],
  k = 7
): number {
  const distances: { dist: number; label: number }[] = [];

  for (let i = 0; i < trainData.length; i++) {
    let dist = 0;
    for (let j = 0; j < query.length; j++) {
      dist += (trainData[i][j] - query[j]) ** 2;
    }
    distances.push({ dist, label: trainLabels[i] });
  }

  distances.sort((a, b) => a.dist - b.dist);
  const topK = distances.slice(0, k);
  const votes = topK.reduce((sum, d) => sum + d.label, 0);
  return votes / k;
}

// Main training function
async function trainModel(): Promise<MLModel> {
  console.log("[ML] Fetching dataset...");
  const response = await fetch("/data/water_potability.csv");
  const text = await response.text();

  console.log("[ML] Parsing CSV...");
  const { features, labels } = parseCSV(text);
  console.log(`[ML] Dataset: ${features.length} samples, ${features[0].length} features`);

  const { means, stds } = computeStats(features);

  console.log("[ML] Training Logistic Regression...");
  const { weights, bias } = trainLogisticRegression(features, labels, means, stds);

  // Store normalized training data for KNN
  const normTrainData = features.map(row => normalize(row, means, stds));

  console.log("[ML] Model trained successfully!");
  console.log("[ML] Weights:", weights.map(w => w.toFixed(4)));

  return {
    weights,
    bias,
    means,
    stds,
    trainData: normTrainData,
    trainLabels: labels,
    trained: true,
  };
}

// Initialize model (called once at app start)
export function initializeModel(): Promise<MLModel> {
  if (globalModel) return Promise.resolve(globalModel);
  if (!trainingPromise) {
    trainingPromise = trainModel().then(model => {
      globalModel = model;
      return model;
    });
  }
  return trainingPromise;
}

export function isModelReady(): boolean {
  return globalModel !== null;
}

// Predict potability using ensemble of Logistic Regression + KNN
export function predictPotability(params: number[]): {
  probability: number;
  potable: boolean;
  confidence: number;
  methodScores: { logistic: number; knn: number };
} {
  if (!globalModel) {
    throw new Error("Model not trained yet. Call initializeModel() first.");
  }

  const { weights, bias, means, stds, trainData, trainLabels } = globalModel;
  const normalized = normalize(params, means, stds);

  // Logistic Regression prediction
  const z = dotProduct(normalized, weights) + bias;
  const lrProb = sigmoid(z);

  // KNN prediction
  const knnProb = knnPredict(trainData, trainLabels, normalized, 7);

  // Ensemble: weighted average (60% LR, 40% KNN)
  const ensembleProb = 0.6 * lrProb + 0.4 * knnProb;

  const potable = ensembleProb >= 0.5;
  const confidence = Math.abs(ensembleProb - 0.5) * 2; // 0-1 scale

  return {
    probability: ensembleProb,
    potable,
    confidence,
    methodScores: { logistic: lrProb, knn: knnProb },
  };
}

// Convert WaterParams object to array in correct order
export function paramsToArray(params: {
  ph: number;
  hardness: number;
  solids: number;
  chloramines: number;
  sulfate: number;
  conductivity: number;
  organic_carbon: number;
  trihalomethanes: number;
  turbidity: number;
}): number[] {
  return [
    params.ph,
    params.hardness,
    params.solids,
    params.chloramines,
    params.sulfate,
    params.conductivity,
    params.organic_carbon,
    params.trihalomethanes,
    params.turbidity,
  ];
}
