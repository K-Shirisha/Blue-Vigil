import { useState, useRef } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { analyzeWaterImage, type AnalysisResult } from "@/lib/waterAnalysis";
import AnalysisReport from "@/components/AnalysisReport";
import { Image, Upload, RotateCcw, Camera } from "lucide-react";

export default function ImageAnalysis() {
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { setPreview(reader.result as string); setResult(null); };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = () => {
    if (!preview) return;
    setAnalyzing(true);
    setTimeout(() => {
      const res = analyzeWaterImage(preview);
      setResult(res);
      setAnalyzing(false);
      const reports = JSON.parse(localStorage.getItem("bluevigil_reports") || "[]");
      reports.unshift({ id: Date.now(), type: "image", result: res, date: new Date().toISOString() });
      localStorage.setItem("bluevigil_reports", JSON.stringify(reports.slice(0, 50)));
    }, 2000);
  };

  const handleReset = () => { setPreview(null); setResult(null); };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Left - Upload */}
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
        <div className="glass-panel rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-primary" />
            <h3 className="font-heading font-semibold text-lg">Upload Water Image</h3>
          </div>

          <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />

          {preview ? (
            <div className="relative rounded-lg overflow-hidden border">
              <img src={preview} alt="Water sample" className="w-full h-64 object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/30 to-transparent" />
            </div>
          ) : (
            <button
              onClick={() => fileRef.current?.click()}
              className="w-full h-64 rounded-lg border-2 border-dashed border-primary/30 flex flex-col items-center justify-center gap-3 hover:border-primary/60 transition-colors bg-primary/5"
            >
              <Upload className="h-10 w-10 text-primary/40" />
              <p className="text-sm text-muted-foreground">Click to upload a water body image</p>
              <p className="text-xs text-muted-foreground/60">JPG, PNG, WEBP supported</p>
            </button>
          )}

          <div className="flex gap-3">
            <Button onClick={preview ? handleAnalyze : () => fileRef.current?.click()} disabled={analyzing} className="water-gradient text-primary-foreground flex-1">
              {!preview ? <><Upload className="mr-2 h-4 w-4" /> Upload Image</> : analyzing ? "Analyzing..." : <><Image className="mr-2 h-4 w-4" /> Analyze Image</>}
            </Button>
            {preview && <Button variant="outline" onClick={handleReset}><RotateCcw className="h-4 w-4" /></Button>}
          </div>

          {preview && !result && !analyzing && (
            <div className="rounded-lg bg-primary/5 p-4 border border-primary/10">
              <p className="text-xs text-muted-foreground">
                <strong>How it works:</strong> Our CNN model analyzes visual features like color saturation, turbidity patterns, surface texture, and algae indicators to assess water quality.
              </p>
            </div>
          )}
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
            <p className="mt-6 text-sm text-muted-foreground font-medium">Processing Image with CNN...</p>
          </div>
        )}
        {!analyzing && result && <AnalysisReport result={result} type="image" />}
        {!analyzing && !result && (
          <div className="glass-panel rounded-xl p-12 flex flex-col items-center justify-center text-center">
            <Image className="h-16 w-16 text-muted-foreground/30 mb-4" />
            <h4 className="font-heading font-semibold text-muted-foreground">Upload a Water Image</h4>
            <p className="text-sm text-muted-foreground/70 mt-1">Upload a photo of a water body on the left to get AI-powered quality analysis</p>
          </div>
        )}
      </div>
    </div>
  );
}
