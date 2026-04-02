// Client-side Machine Learning: Logistic Regression + KNN + Random Forest ensemble for water potability prediction

export interface DecisionTree {
  featureIndex?: number;
  threshold?: number;
  left?: DecisionTree;
  right?: DecisionTree;
  prediction?: number;
}

export interface MLModel {
  weights: number[];
  bias: number;
  means: number[];
  stds: number[];
  trainData: number[][];
  trainLabels: number[];
  forest: DecisionTree[];
  trained: boolean;
}

const FEATURE_NAMES = [
  "ph", "Hardness", "Solids", "Chloramines", "Sulfate",
  "Conductivity", "Organic_carbon", "Trihalomethanes", "Turbidity"
];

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
    for (let j = 0; j < 9; j++) {
      const val = cols[j].trim();
      if (val === "" || val === "NA" || isNaN(Number(val))) {
        row.push(DEFAULT_MEANS[j]);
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

// --- Logistic Regression ---
function trainLogisticRegression(
  features: number[][], labels: number[], means: number[], stds: number[],
  lr = 0.01, epochs = 300
): { weights: number[]; bias: number } {
  const n = features.length;
  const d = features[0].length;
  const weights = new Array(d).fill(0);
  let bias = 0;
  const normFeatures = features.map(row => normalize(row, means, stds));

  for (let epoch = 0; epoch < epochs; epoch++) {
    const dw = new Array(d).fill(0);
    let db = 0;
    for (let i = 0; i < n; i++) {
      const z = dotProduct(normFeatures[i], weights) + bias;
      const error = sigmoid(z) - labels[i];
      for (let j = 0; j < d; j++) dw[j] += error * normFeatures[i][j];
      db += error;
    }
    const lambda = 0.01;
    for (let j = 0; j < d; j++) weights[j] -= lr * (dw[j] / n + lambda * weights[j]);
    bias -= lr * (db / n);
  }
  return { weights, bias };
}

// --- KNN ---
function knnPredict(trainData: number[][], trainLabels: number[], query: number[], k = 7): number {
  const distances: { dist: number; label: number }[] = [];
  for (let i = 0; i < trainData.length; i++) {
    let dist = 0;
    for (let j = 0; j < query.length; j++) dist += (trainData[i][j] - query[j]) ** 2;
    distances.push({ dist, label: trainLabels[i] });
  }
  distances.sort((a, b) => a.dist - b.dist);
  return distances.slice(0, k).reduce((sum, d) => sum + d.label, 0) / k;
}

// --- Random Forest ---
function giniImpurity(labels: number[]): number {
  if (labels.length === 0) return 0;
  const p = labels.reduce((s, l) => s + l, 0) / labels.length;
  return 2 * p * (1 - p);
}

function bootstrapSample(features: number[][], labels: number[]): { bFeatures: number[][]; bLabels: number[] } {
  const n = features.length;
  const bFeatures: number[][] = [];
  const bLabels: number[] = [];
  for (let i = 0; i < n; i++) {
    const idx = Math.floor(Math.random() * n);
    bFeatures.push(features[idx]);
    bLabels.push(labels[idx]);
  }
  return { bFeatures, bLabels };
}

function buildTree(features: number[][], labels: number[], depth: number, maxDepth: number, maxFeatures: number): DecisionTree {
  // Base cases
  if (depth >= maxDepth || labels.length <= 10) {
    const avg = labels.length > 0 ? labels.reduce((s, l) => s + l, 0) / labels.length : 0.5;
    return { prediction: avg };
  }
  const uniqueLabels = new Set(labels);
  if (uniqueLabels.size === 1) {
    return { prediction: labels[0] };
  }

  const d = features[0].length;
  // Random feature subset
  const featureIndices: number[] = [];
  const allFeatures = Array.from({ length: d }, (_, i) => i);
  for (let i = 0; i < maxFeatures; i++) {
    const idx = Math.floor(Math.random() * allFeatures.length);
    featureIndices.push(allFeatures.splice(idx, 1)[0]);
  }

  let bestGini = Infinity;
  let bestFeature = 0;
  let bestThreshold = 0;
  let bestLeftIdx: number[] = [];
  let bestRightIdx: number[] = [];

  for (const fi of featureIndices) {
    // Sample thresholds from data
    const values = features.map(r => r[fi]);
    const sorted = [...new Set(values)].sort((a, b) => a - b);
    const step = Math.max(1, Math.floor(sorted.length / 10));
    
    for (let t = 0; t < sorted.length; t += step) {
      const threshold = sorted[t];
      const leftIdx: number[] = [];
      const rightIdx: number[] = [];
      for (let i = 0; i < features.length; i++) {
        if (features[i][fi] <= threshold) leftIdx.push(i);
        else rightIdx.push(i);
      }
      if (leftIdx.length === 0 || rightIdx.length === 0) continue;
      
      const leftLabels = leftIdx.map(i => labels[i]);
      const rightLabels = rightIdx.map(i => labels[i]);
      const gini = (leftLabels.length * giniImpurity(leftLabels) + rightLabels.length * giniImpurity(rightLabels)) / labels.length;
      
      if (gini < bestGini) {
        bestGini = gini;
        bestFeature = fi;
        bestThreshold = threshold;
        bestLeftIdx = leftIdx;
        bestRightIdx = rightIdx;
      }
    }
  }

  if (bestLeftIdx.length === 0 || bestRightIdx.length === 0) {
    return { prediction: labels.reduce((s, l) => s + l, 0) / labels.length };
  }

  return {
    featureIndex: bestFeature,
    threshold: bestThreshold,
    left: buildTree(bestLeftIdx.map(i => features[i]), bestLeftIdx.map(i => labels[i]), depth + 1, maxDepth, maxFeatures),
    right: buildTree(bestRightIdx.map(i => features[i]), bestRightIdx.map(i => labels[i]), depth + 1, maxDepth, maxFeatures),
  };
}

function predictTree(tree: DecisionTree, sample: number[]): number {
  if (tree.prediction !== undefined) return tree.prediction;
  if (sample[tree.featureIndex!] <= tree.threshold!) {
    return predictTree(tree.left!, sample);
  }
  return predictTree(tree.right!, sample);
}

function trainRandomForest(features: number[][], labels: number[], nTrees = 30, maxDepth = 10): DecisionTree[] {
  const maxFeatures = Math.floor(Math.sqrt(features[0].length));
  const trees: DecisionTree[] = [];
  for (let t = 0; t < nTrees; t++) {
    const { bFeatures, bLabels } = bootstrapSample(features, labels);
    trees.push(buildTree(bFeatures, bLabels, 0, maxDepth, maxFeatures));
  }
  return trees;
}

function randomForestPredict(forest: DecisionTree[], sample: number[]): number {
  const predictions = forest.map(tree => predictTree(tree, sample));
  return predictions.reduce((s, p) => s + p, 0) / predictions.length;
}

// --- Training ---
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

  console.log("[ML] Training Random Forest (30 trees)...");
  const forest = trainRandomForest(features, labels, 30, 10);

  const normTrainData = features.map(row => normalize(row, means, stds));

  console.log("[ML] All models trained successfully!");

  return {
    weights, bias, means, stds,
    trainData: normTrainData,
    trainLabels: labels,
    forest,
    trained: true,
  };
}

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

// Predict using ensemble of LR + KNN + Random Forest
export function predictPotability(params: number[]): {
  probability: number;
  potable: boolean;
  confidence: number;
  methodScores: { logistic: number; knn: number; randomForest: number };
} {
  if (!globalModel) throw new Error("Model not trained yet.");

  const { weights, bias, means, stds, trainData, trainLabels, forest } = globalModel;
  const normalized = normalize(params, means, stds);

  const lrProb = sigmoid(dotProduct(normalized, weights) + bias);
  const knnProb = knnPredict(trainData, trainLabels, normalized, 7);
  const rfProb = randomForestPredict(forest, params); // RF uses raw features

  // Ensemble: 35% RF, 35% LR, 30% KNN
  const ensembleProb = 0.35 * rfProb + 0.35 * lrProb + 0.30 * knnProb;

  return {
    probability: ensembleProb,
    potable: ensembleProb >= 0.5,
    confidence: Math.abs(ensembleProb - 0.5) * 2,
    methodScores: { logistic: lrProb, knn: knnProb, randomForest: rfProb },
  };
}

export function paramsToArray(params: {
  ph: number; hardness: number; solids: number; chloramines: number;
  sulfate: number; conductivity: number; organic_carbon: number;
  trihalomethanes: number; turbidity: number;
}): number[] {
  return [params.ph, params.hardness, params.solids, params.chloramines,
    params.sulfate, params.conductivity, params.organic_carbon,
    params.trihalomethanes, params.turbidity];
}
