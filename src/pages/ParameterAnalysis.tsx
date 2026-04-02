import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { analyzeWaterParams, type WaterParams, type AnalysisResult } from "@/lib/waterAnalysis";
import { initializeModel, isModelReady, predictPotability, paramsToArray } from "@/lib/mlModel";
import AnalysisReport from "@/components/AnalysisReport";
import { FlaskConical, RotateCcw, Beaker, BrainCircuit, Loader2 } from "lucide-react";

const FIELDS: { key: keyof WaterParams; label: string; placeholder: string; unit: string }[] = [
  { key: "ph", label: "pH Level", placeholder: "7.0", unit: "" },
  { key: "hardness", label: "Hardness", placeholder: "200", unit: "mg/L" },
  { key: "solids", label: "Total Dissolved Solids", placeholder: "20000", unit: "mg/L" },
  { key: "chloramines", label: "Chloramines", placeholder: "4.0", unit: "mg/L" },
  { key: "sulfate", label: "Sulfate", placeholder: "250", unit: "mg/L" },
  { key: "conductivity", label: "Conductivity", placeholder: "400", unit: "μS/cm" },
  { key: "organic_carbon", label: "Organic Carbon", placeholder: "10", unit: "mg/L" },
  { key: "trihalomethanes", label: "Trihalomethanes", placeholder: "60", unit: "μg/L" },
  { key: "turbidity", label: "Turbidity", placeholder: "3.0", unit: "NTU" },
];

export default function ParameterAnalysis() {
  const [values, setValues] = useState<Record<string, string>>({});
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [modelReady, setModelReady] = useState(isModelReady());
  const [modelLoading, setModelLoading] = useState(!isModelReady());

  useEffect(() => {
    if (!isModelReady()) {
      setModelLoading(true);
      initializeModel().then(() => {
        setModelReady(true);
        setModelLoading(false);
      }).catch(err => {
        console.error("[ML] Training failed:", err);
        setModelLoading(false);
      });
    }
  }, []);

  const handleAnalyze = () => {
    const params: WaterParams = {
      ph: parseFloat(values.ph || "7"),
      hardness: parseFloat(values.hardness || "200"),
      solids: parseFloat(values.solids || "20000"),
      chloramines: parseFloat(values.chloramines || "4"),
      sulfate: parseFloat(values.sulfate || "250"),
      conductivity: parseFloat(values.conductivity || "400"),
      organic_carbon: parseFloat(values.organic_carbon || "10"),
      trihalomethanes: parseFloat(values.trihalomethanes || "60"),
      turbidity: parseFloat(values.turbidity || "3"),
    };
    setAnalyzing(true);
    setTimeout(() => {
      let mlPrediction;
      if (modelReady) {
        try {
          mlPrediction = predictPotability(paramsToArray(params));
        } catch (e) {
          console.warn("[ML] Prediction failed, using rule-based:", e);
        }
      }
      const analysisResult = analyzeWaterParams(params, mlPrediction);
      setResult(analysisResult);
      setAnalyzing(false);
      // Save to reports
      const reports = JSON.parse(localStorage.getItem("bluevigil_reports") || "[]");
      reports.unshift({ id: Date.now(), type: "parameter", params, result: analysisResult, date: new Date().toISOString() });
      localStorage.setItem("bluevigil_reports", JSON.stringify(reports.slice(0, 50)));
    }, 1500);
  };

  const handleReset = () => { setValues({}); setResult(null); };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Left - Input */}
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
        <div className="glass-panel rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Beaker className="h-5 w-5 text-primary" />
              <h3 className="font-heading font-semibold text-lg">Water Parameters</h3>
            </div>
            <div className="flex items-center gap-1.5">
              {modelLoading ? (
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Training ML Model...
                </span>
              ) : modelReady ? (
                <span className="flex items-center gap-1.5 text-xs text-safe bg-safe/10 px-2.5 py-1 rounded-full">
                  <BrainCircuit className="h-3 w-3" />
                  ML Model Ready
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-xs text-warning bg-warning/10 px-2.5 py-1 rounded-full">
                  <BrainCircuit className="h-3 w-3" />
                  Rule-Based Mode
                </span>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {FIELDS.map(f => (
              <div key={f.key} className="space-y-1.5">
                <Label htmlFor={f.key} className="text-xs font-medium">{f.label} {f.unit && <span className="text-muted-foreground">({f.unit})</span>}</Label>
                <Input
                  id={f.key}
                  type="number"
                  step="any"
                  placeholder={f.placeholder}
                  value={values[f.key] || ""}
                  onChange={e => setValues(prev => ({ ...prev, [f.key]: e.target.value }))}
                  className="h-9"
                />
              </div>
            ))}
          </div>
          <div className="flex gap-3 mt-6">
            <Button onClick={handleAnalyze} disabled={analyzing} className="water-gradient text-primary-foreground flex-1">
              <FlaskConical className="mr-2 h-4 w-4" />
              {analyzing ? "Analyzing..." : "Analyze Water Quality"}
            </Button>
            <Button variant="outline" onClick={handleReset}><RotateCcw className="h-4 w-4" /></Button>
          </div>
        </div>
      </motion.div>

      {/* Right - Results */}
      <div>
        {analyzing && (
          <div className="glass-panel rounded-xl p-12 flex flex-col items-center justify-center">
            <div className="relative w-16 h-16">
              <div className="absolute inset-0 rounded-full water-gradient animate-ripple" />
              <div className="absolute inset-2 rounded-full water-gradient animate-ripple" style={{ animationDelay: "0.5s" }} />
              <div className="absolute inset-4 rounded-full water-gradient opacity-80" />
            </div>
            <p className="mt-6 text-sm text-muted-foreground font-medium">Running ML Analysis...</p>
          </div>
        )}
        {!analyzing && result && <AnalysisReport result={result} type="parameter" />}
        {!analyzing && !result && (
          <div className="glass-panel rounded-xl p-12 flex flex-col items-center justify-center text-center">
            <FlaskConical className="h-16 w-16 text-muted-foreground/30 mb-4" />
            <h4 className="font-heading font-semibold text-muted-foreground">Enter Water Parameters</h4>
            <p className="text-sm text-muted-foreground/70 mt-1">Fill in the water test values on the left to get analysis results</p>
          </div>
        )}
      </div>
    </div>
  );
}
