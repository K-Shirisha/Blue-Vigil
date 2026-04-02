import { motion } from "framer-motion";
import type { AnalysisResult } from "@/lib/waterAnalysis";
import { AlertTriangle, CheckCircle, XCircle, TrendingDown, TrendingUp, Minus, ShieldAlert, Droplets, Activity, BrainCircuit } from "lucide-react";
import { Progress } from "@/components/ui/progress";

const statusConfig = {
  safe: { icon: CheckCircle, class: "status-safe", label: "Safe" },
  warning: { icon: AlertTriangle, class: "status-warning", label: "Warning" },
  danger: { icon: XCircle, class: "status-danger", label: "Danger" },
};

const trendIcons = { improving: TrendingUp, stable: Minus, declining: TrendingDown };

const PARAM_LABELS: Record<string, string> = {
  ph: "pH Level",
  hardness: "Hardness",
  solids: "Total Dissolved Solids",
  chloramines: "Chloramines",
  sulfate: "Sulfate",
  conductivity: "Conductivity",
  organic_carbon: "Organic Carbon",
  trihalomethanes: "Trihalomethanes",
  turbidity: "Turbidity",
};

export default function AnalysisReport({ result, type }: { result: AnalysisResult; type: "parameter" | "image" }) {
  const potabilityColor = result.potability === "Safe" ? "text-safe" : result.potability === "Moderately Contaminated" ? "text-warning" : "text-danger";
  const TrendIcon = trendIcons[result.futureCondition.trend];

  return (
    <div className="space-y-6">
      {/* Overall Score */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-panel rounded-xl p-6">
        <div className="flex flex-col md:flex-row items-center gap-6">
          <div className="relative w-32 h-32 flex-shrink-0">
            <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
              <circle cx="60" cy="60" r="52" fill="none" strokeWidth="10" className="stroke-muted" />
              <circle cx="60" cy="60" r="52" fill="none" strokeWidth="10" strokeDasharray={`${result.score * 3.27} 327`} strokeLinecap="round" className={result.score >= 75 ? "stroke-safe" : result.score >= 50 ? "stroke-warning" : "stroke-danger"} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-heading font-bold">{result.score}</span>
              <span className="text-xs text-muted-foreground">/ 100</span>
            </div>
          </div>
          <div className="text-center md:text-left flex-1">
            <p className="text-sm text-muted-foreground mb-1">{type === "image" ? "Image Analysis" : "Parameter Analysis"} Result</p>
            <h3 className={`text-2xl font-heading font-bold ${potabilityColor}`}>{result.potability}</h3>
            <p className="text-sm text-muted-foreground mt-2">
              {result.potability === "Safe" ? "This water meets safety standards for consumption." : result.potability === "Moderately Contaminated" ? "Water shows some contamination. Treatment recommended." : "Water is heavily contaminated. Do NOT consume without treatment."}
            </p>
          </div>
        </div>
      </motion.div>

      {/* ML Model Insights */}
      {result.mlPrediction && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <h4 className="font-heading font-semibold text-lg mb-3 flex items-center gap-2"><BrainCircuit className="h-5 w-5 text-primary" /> ML Model Predictions</h4>
          <div className="glass-panel rounded-lg p-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Logistic Regression</p>
                <p className={`text-xl font-bold ${result.mlPrediction.logisticScore >= 0.5 ? "text-safe" : "text-danger"}`}>
                  {(result.mlPrediction.logisticScore * 100).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">KNN (k=7)</p>
                <p className={`text-xl font-bold ${result.mlPrediction.knnScore >= 0.5 ? "text-safe" : "text-danger"}`}>
                  {(result.mlPrediction.knnScore * 100).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Random Forest</p>
                <p className={`text-xl font-bold ${result.mlPrediction.randomForestScore >= 0.5 ? "text-safe" : "text-danger"}`}>
                  {(result.mlPrediction.randomForestScore * 100).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Ensemble</p>
                <p className={`text-xl font-bold ${result.mlPrediction.probability >= 0.5 ? "text-safe" : "text-danger"}`}>
                  {(result.mlPrediction.probability * 100).toFixed(1)}%
                </p>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-border/50">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Model Confidence</span>
                <span className="font-medium">{(result.mlPrediction.confidence * 100).toFixed(0)}%</span>
              </div>
              <div className="w-full bg-muted rounded-full h-1.5 mt-1.5">
                <div
                  className={`h-1.5 rounded-full ${result.mlPrediction.confidence > 0.6 ? "bg-safe" : result.mlPrediction.confidence > 0.3 ? "bg-warning" : "bg-danger"}`}
                  style={{ width: `${result.mlPrediction.confidence * 100}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Trained on 3,276 samples using Logistic Regression + KNN + Random Forest (30 trees) ensemble
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Parameters Grid */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <h4 className="font-heading font-semibold text-lg mb-3 flex items-center gap-2"><Activity className="h-5 w-5 text-primary" /> Parameter Breakdown</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Object.entries(result.parameterScores).map(([key, data]) => {
            const cfg = statusConfig[data.status];
            const Icon = cfg.icon;
            return (
              <div key={key} className={`rounded-lg border p-3 ${cfg.class}`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium">{PARAM_LABELS[key] || key}</span>
                  <Icon className="h-4 w-4" />
                </div>
                <p className="text-lg font-bold">{data.value.toFixed(2)}</p>
                <p className="text-xs opacity-70">Ideal: {data.ideal}</p>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Diseases */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <h4 className="font-heading font-semibold text-lg mb-3 flex items-center gap-2"><ShieldAlert className="h-5 w-5 text-destructive" /> Possible Health Risks</h4>
        <div className="space-y-3">
          {result.diseases.map((d, i) => (
            <div key={i} className="glass-panel rounded-lg p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <h5 className="font-medium text-sm">{d.name}</h5>
                  <p className="text-xs text-muted-foreground mt-1">{d.prevention}</p>
                </div>
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${d.risk === "High" ? "status-danger" : d.risk === "Medium" ? "status-warning" : "status-safe"}`}>
                  {d.risk} Risk
                </span>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Future Condition */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <h4 className="font-heading font-semibold text-lg mb-3 flex items-center gap-2"><Droplets className="h-5 w-5 text-primary" /> Future Condition Prediction</h4>
        <div className={`glass-panel rounded-lg p-5 border-l-4 ${result.futureCondition.trend === "improving" ? "border-l-safe" : result.futureCondition.trend === "stable" ? "border-l-warning" : "border-l-danger"}`}>
          <div className="flex items-center gap-2 mb-2">
            <TrendIcon className={`h-5 w-5 ${result.futureCondition.trend === "improving" ? "text-safe" : result.futureCondition.trend === "stable" ? "text-warning" : "text-danger"}`} />
            <span className="font-medium capitalize">{result.futureCondition.trend} Trend</span>
          </div>
          <p className="text-sm font-medium">{result.futureCondition.prediction}</p>
          <p className="text-xs text-muted-foreground mt-2">{result.futureCondition.details}</p>
        </div>
      </motion.div>
    </div>
  );
}
