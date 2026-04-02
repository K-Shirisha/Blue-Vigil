// Water quality parameters and ML-like prediction logic

export interface WaterParams {
  ph: number;
  hardness: number;
  solids: number;
  chloramines: number;
  sulfate: number;
  conductivity: number;
  organic_carbon: number;
  trihalomethanes: number;
  turbidity: number;
}

export interface AnalysisResult {
  potability: "Safe" | "Moderately Contaminated" | "Highly Contaminated";
  score: number; // 0-100, higher = safer
  parameterScores: Record<string, { value: number; status: "safe" | "warning" | "danger"; ideal: string }>;
  diseases: { name: string; risk: "Low" | "Medium" | "High"; prevention: string }[];
  futureCondition: { prediction: string; trend: "improving" | "stable" | "declining"; details: string };
  mlPrediction?: { probability: number; confidence: number; logisticScore: number; knnScore: number; randomForestScore: number };
}

const SAFE_RANGES: Record<string, [number, number]> = {
  ph: [6.5, 8.5],
  hardness: [60, 180],
  solids: [500, 30000],
  chloramines: [1, 4],
  sulfate: [100, 300],
  conductivity: [200, 600],
  organic_carbon: [2, 16],
  trihalomethanes: [0, 80],
  turbidity: [0, 4],
};

function scoreParam(key: string, value: number): { score: number; status: "safe" | "warning" | "danger" } {
  const [min, max] = SAFE_RANGES[key];
  if (value >= min && value <= max) return { score: 100, status: "safe" };
  const dist = value < min ? (min - value) / min : (value - max) / max;
  if (dist < 0.3) return { score: 70, status: "warning" };
  return { score: 30, status: "danger" };
}

const IDEAL_MAP: Record<string, string> = {
  ph: "6.5 - 8.5",
  hardness: "60 - 180 mg/L",
  solids: "500 - 30,000 mg/L",
  chloramines: "1 - 4 mg/L",
  sulfate: "100 - 300 mg/L",
  conductivity: "200 - 600 μS/cm",
  organic_carbon: "2 - 16 mg/L",
  trihalomethanes: "0 - 80 μg/L",
  turbidity: "0 - 4 NTU",
};

export function analyzeWaterParams(params: WaterParams, mlPrediction?: { probability: number; potable: boolean; confidence: number; methodScores: { logistic: number; knn: number; randomForest: number } }): AnalysisResult {
  const parameterScores: AnalysisResult["parameterScores"] = {};
  let totalScore = 0;

  for (const [key, value] of Object.entries(params)) {
    const { score, status } = scoreParam(key, value);
    parameterScores[key] = { value, status, ideal: IDEAL_MAP[key] };
    totalScore += score;
  }

  let avgScore: number;
  let potability: AnalysisResult["potability"];

  if (mlPrediction) {
    // Use ML ensemble prediction: blend ML probability with rule-based score
    const ruleScore = totalScore / 9;
    const mlScore = mlPrediction.probability * 100;
    // Weighted blend: 65% ML, 35% rule-based
    avgScore = 0.65 * mlScore + 0.35 * ruleScore;
    potability = avgScore >= 65 ? "Safe" : avgScore >= 40 ? "Moderately Contaminated" : "Highly Contaminated";
  } else {
    avgScore = totalScore / 9;
    potability = avgScore >= 75 ? "Safe" : avgScore >= 50 ? "Moderately Contaminated" : "Highly Contaminated";
  }

  const diseases = getDiseases(params, parameterScores);
  const futureCondition = predictFuture(params, avgScore);

  return {
    potability,
    score: Math.round(avgScore),
    parameterScores,
    diseases,
    futureCondition,
    mlPrediction: mlPrediction ? {
      probability: mlPrediction.probability,
      confidence: mlPrediction.confidence,
      logisticScore: mlPrediction.methodScores.logistic,
      knnScore: mlPrediction.methodScores.knn,
      randomForestScore: mlPrediction.methodScores.randomForest,
    } : undefined,
  };
}

function getDiseases(params: WaterParams, scores: AnalysisResult["parameterScores"]): AnalysisResult["diseases"] {
  const diseases: AnalysisResult["diseases"] = [];

  if (scores.ph.status !== "safe") {
    diseases.push({
      name: "Gastrointestinal Irritation",
      risk: params.ph < 6.5 ? "High" : "Medium",
      prevention: "Install pH neutralization filters. Add alkaline minerals to water supply.",
    });
  }
  if (scores.turbidity.status !== "safe") {
    diseases.push({
      name: "Waterborne Infections (Cholera, Typhoid)",
      risk: params.turbidity > 6 ? "High" : "Medium",
      prevention: "Use multi-stage filtration. Boil water before consumption. Install UV purifiers.",
    });
  }
  if (scores.chloramines.status !== "safe") {
    diseases.push({
      name: "Skin & Eye Irritation / Respiratory Issues",
      risk: params.chloramines > 6 ? "High" : "Medium",
      prevention: "Install activated carbon filters. Reduce chloramine dosage at treatment plant.",
    });
  }
  if (scores.trihalomethanes.status !== "safe") {
    diseases.push({
      name: "Cancer Risk (Bladder, Colon)",
      risk: params.trihalomethanes > 100 ? "High" : "Medium",
      prevention: "Use granular activated carbon. Switch to alternative disinfection methods.",
    });
  }
  if (scores.hardness.status !== "safe") {
    diseases.push({
      name: "Kidney Stones / Cardiovascular Issues",
      risk: params.hardness > 300 ? "High" : "Low",
      prevention: "Install water softeners. Use reverse osmosis filtration systems.",
    });
  }
  if (scores.organic_carbon.status !== "safe") {
    diseases.push({
      name: "Liver Damage / Neurological Effects",
      risk: params.organic_carbon > 20 ? "High" : "Medium",
      prevention: "Enhanced coagulation and filtration. Regular source water monitoring.",
    });
  }
  if (scores.sulfate.status !== "safe") {
    diseases.push({
      name: "Diarrhea / Dehydration",
      risk: params.sulfate > 400 ? "High" : "Low",
      prevention: "Use reverse osmosis or distillation. Blend with low-sulfate water sources.",
    });
  }

  if (diseases.length === 0) {
    diseases.push({ name: "No significant health risks detected", risk: "Low", prevention: "Continue regular water quality monitoring." });
  }

  return diseases;
}

function predictFuture(params: WaterParams, score: number): AnalysisResult["futureCondition"] {
  const dangerCount = Object.entries(params).filter(([key]) => {
    const { status } = scoreParam(key, params[key as keyof WaterParams]);
    return status === "danger";
  }).length;

  if (dangerCount >= 4) {
    return {
      prediction: "Water quality is expected to deteriorate further without intervention.",
      trend: "declining",
      details: `${dangerCount} parameters are in critical range. Immediate remediation recommended. Without treatment, contamination levels may increase by 15-25% in the next 30 days.`,
    };
  }
  if (dangerCount >= 2 || score < 65) {
    return {
      prediction: "Water quality may fluctuate. Monitoring and mild treatment advised.",
      trend: "stable",
      details: `${dangerCount} parameters need attention. With targeted treatment, quality can improve within 2-4 weeks. Regular monitoring every 48 hours recommended.`,
    };
  }
  return {
    prediction: "Water quality is expected to remain stable and safe for consumption.",
    trend: "improving",
    details: "All major parameters are within acceptable limits. Continue routine monitoring on a weekly basis to maintain quality standards.",
  };
}

export function analyzeWaterImage(_imageData: string, mlPredictFn?: (params: number[]) => { probability: number; potable: boolean; confidence: number; methodScores: { logistic: number; knn: number; randomForest: number } }): AnalysisResult {
  // Simulate CNN-based image analysis with randomized realistic results
  const rand = (min: number, max: number) => Math.random() * (max - min) + min;
  const turbidityFromImage = rand(1, 8);
  const colorScore = rand(40, 95);

  const simulatedParams: WaterParams = {
    ph: rand(5.5, 9),
    hardness: rand(50, 350),
    solids: rand(300, 50000),
    chloramines: rand(0.5, 8),
    sulfate: rand(80, 450),
    conductivity: rand(150, 800),
    organic_carbon: rand(1, 25),
    trihalomethanes: rand(10, 120),
    turbidity: turbidityFromImage,
  };

  const paramsArray = [
    simulatedParams.ph, simulatedParams.hardness, simulatedParams.solids,
    simulatedParams.chloramines, simulatedParams.sulfate, simulatedParams.conductivity,
    simulatedParams.organic_carbon, simulatedParams.trihalomethanes, simulatedParams.turbidity,
  ];

  const mlPrediction = mlPredictFn ? mlPredictFn(paramsArray) : undefined;
  const result = analyzeWaterParams(simulatedParams, mlPrediction);
  // Adjust score based on "visual analysis"
  const visualAdjust = colorScore > 70 ? 5 : colorScore > 50 ? 0 : -10;
  result.score = Math.max(0, Math.min(100, result.score + visualAdjust));

  return result;
}

export const HEATMAP_DATA = [
  { lat: 17.385, lng: 78.4867, name: "Hyderabad - Hussain Sagar", quality: 35 },
  { lat: 17.4399, lng: 78.3489, name: "Hyderabad - Osmansagar", quality: 72 },
  { lat: 28.6139, lng: 77.209, name: "Delhi - Yamuna River", quality: 22 },
  { lat: 19.076, lng: 72.8777, name: "Mumbai - Mithi River", quality: 30 },
  { lat: 12.9716, lng: 77.5946, name: "Bangalore - Bellandur Lake", quality: 18 },
  { lat: 13.0827, lng: 80.2707, name: "Chennai - Adyar River", quality: 40 },
  { lat: 22.5726, lng: 88.3639, name: "Kolkata - Hooghly River", quality: 45 },
  { lat: 26.8467, lng: 80.9462, name: "Lucknow - Gomti River", quality: 38 },
  { lat: 23.2599, lng: 77.4126, name: "Bhopal - Upper Lake", quality: 65 },
  { lat: 15.3173, lng: 75.7139, name: "Hubli - Unkal Lake", quality: 55 },
  { lat: 25.4358, lng: 81.8463, name: "Prayagraj - Sangam", quality: 42 },
  { lat: 30.7333, lng: 76.7794, name: "Chandigarh - Sukhna Lake", quality: 78 },
  { lat: 21.1702, lng: 72.8311, name: "Surat - Tapi River", quality: 33 },
  { lat: 11.0168, lng: 76.9558, name: "Coimbatore - Noyyal River", quality: 48 },
  { lat: 26.9124, lng: 75.7873, name: "Jaipur - Amanishah Nallah", quality: 25 },
  { lat: 18.5901, lng: 79.002, name: "Basar - Local Water Body", quality: 68 },
];
