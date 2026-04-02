import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { FileText, FlaskConical, Image, Trash2, Eye, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import AnalysisReport from "@/components/AnalysisReport";
import type { AnalysisResult } from "@/lib/waterAnalysis";

interface Report {
  id: number;
  type: "parameter" | "image";
  result: AnalysisResult;
  date: string;
  params?: any;
}

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [viewing, setViewing] = useState<Report | null>(null);

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem("bluevigil_reports") || "[]");
    setReports(stored);
  }, []);

  const deleteReport = (id: number) => {
    const updated = reports.filter(r => r.id !== id);
    setReports(updated);
    localStorage.setItem("bluevigil_reports", JSON.stringify(updated));
  };

  if (viewing) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-heading font-semibold text-lg">
            {viewing.type === "parameter" ? "Parameter" : "Image"} Analysis Report — {new Date(viewing.date).toLocaleDateString()}
          </h3>
          <Button variant="outline" size="sm" onClick={() => setViewing(null)}>
            <X className="mr-1 h-4 w-4" /> Close
          </Button>
        </div>
        <AnalysisReport result={viewing.result} type={viewing.type} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        {reports.length === 0 ? (
          <div className="glass-panel rounded-xl p-12 text-center">
            <FileText className="h-16 w-16 text-muted-foreground/30 mx-auto mb-4" />
            <h4 className="font-heading font-semibold text-muted-foreground">No Reports Yet</h4>
            <p className="text-sm text-muted-foreground/70 mt-1">Run a parameter or image analysis to generate reports</p>
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((report, i) => (
              <motion.div key={report.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="glass-panel rounded-lg p-4 flex items-center gap-4">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${report.type === "parameter" ? "bg-primary/10 text-primary" : "bg-secondary/10 text-secondary"}`}>
                  {report.type === "parameter" ? <FlaskConical className="h-5 w-5" /> : <Image className="h-5 w-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{report.type === "parameter" ? "Parameter" : "Image"} Analysis</p>
                  <p className="text-xs text-muted-foreground">{new Date(report.date).toLocaleString()}</p>
                </div>
                <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${report.result.potability === "Safe" ? "status-safe" : report.result.potability === "Moderately Contaminated" ? "status-warning" : "status-danger"}`}>
                  {report.result.score}/100
                </span>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setViewing(report)}><Eye className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deleteReport(report.id)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
