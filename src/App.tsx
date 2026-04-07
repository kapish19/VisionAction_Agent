/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from "react";
import { 
  Upload, 
  CheckCircle, 
  AlertTriangle, 
  Search, 
  FileText, 
  Truck, 
  MapPin, 
  Star, 
  ShieldAlert,
  Loader2,
  ChevronRight,
  RefreshCw,
  Camera
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { analyzeImages, findVendors, generateWorkOrder } from "./services/geminiService.ts";
import { DefectSeverity, InspectionResult, Vendor, WorkOrder, Defect } from "./types.ts";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [images, setImages] = useState<string[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<InspectionResult | null>(null);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [isSearchingVendors, setIsSearchingVendors] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  const [workOrder, setWorkOrder] = useState<WorkOrder | null>(null);
  const [isGeneratingWorkOrder, setIsGeneratingWorkOrder] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inspectionMode, setInspectionMode] = useState<"Single" | "Multi-Angle" | "Before-After">("Single");
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      processFiles(Array.from(files));
    }
  };

  const processFiles = (files: File[]) => {
    const readers = files.map(file => {
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
    });

    Promise.all(readers).then(base64s => {
      setImages(prev => [...prev, ...base64s].slice(0, 5)); // Limit to 5 images
      resetState();
    });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files) {
      processFiles(Array.from(files));
    }
  };

  const resetState = () => {
    setResult(null);
    setVendors([]);
    setSelectedVendor(null);
    setWorkOrder(null);
    setError(null);
  };

  const handleReset = () => {
    setImages([]);
    resetState();
  };

  const handleAnalyze = async () => {
    if (images.length === 0) return;
    setIsAnalyzing(true);
    setError(null);
    try {
      const base64s = images.map(img => img.split(",")[1]);
      const analysis = await analyzeImages(base64s, inspectionMode);
      setResult(analysis);
      
      const criticalDefect = analysis.defects.find(d => d.severity === DefectSeverity.CRITICAL);
      if (criticalDefect) {
        handleFindVendors(criticalDefect.description);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to analyze images. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFindVendors = async (description: string) => {
    setIsSearchingVendors(true);
    try {
      const foundVendors = await findVendors(description);
      setVendors(foundVendors);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearchingVendors(false);
    }
  };

  const handleGenerateWorkOrder = async (vendor: Vendor) => {
    if (!result) return;
    setSelectedVendor(vendor);
    setIsGeneratingWorkOrder(true);
    try {
      const criticalDefect = result.defects.find(d => d.severity === DefectSeverity.CRITICAL);
      const wo = await generateWorkOrder(vendor, criticalDefect || result.defects[0]);
      setWorkOrder(wo);
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingWorkOrder(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#E4E3E0] font-sans selection:bg-[#F27D26] selection:text-white pb-20 lg:pb-12">
      {/* Header */}
      <header className="border-b border-[#2A2A2A] p-4 md:p-6 flex flex-col sm:flex-row justify-between items-center bg-[#0F0F0F] sticky top-0 z-50 gap-4">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="w-10 h-10 bg-[#F27D26] rounded-lg flex items-center justify-center shadow-[0_0_20px_rgba(242,125,38,0.3)] shrink-0">
            <ShieldAlert className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold tracking-tight uppercase">VisionAction <span className="text-[#F27D26]">QC</span></h1>
            <p className="text-[9px] md:text-[10px] font-mono text-[#8E9299] uppercase tracking-widest">Autonomous Quality Control Agent v1.1.0</p>
          </div>
        </div>
        <div className="flex items-center gap-2 md:gap-4 w-full sm:w-auto justify-between sm:justify-end">
          <div className="hidden lg:flex items-center gap-2 px-3 py-1 bg-[#1A1A1A] border border-[#2A2A2A] rounded-full">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-[10px] font-mono uppercase tracking-tighter">Neural Engine Active</span>
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            {images.length > 0 && (
              <button 
                onClick={handleReset}
                className="flex-1 sm:flex-none border border-[#2A2A2A] hover:bg-[#1A1A1A] text-[#8E9299] px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center justify-center gap-2 active:scale-95 min-h-[44px]"
              >
                <RefreshCw className="w-4 h-4" />
                Reset
              </button>
            )}
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 sm:flex-none bg-[#1A1A1A] border border-[#2A2A2A] hover:border-[#F27D26] text-white px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center justify-center gap-2 shadow-lg active:scale-95 min-h-[44px]"
            >
              <Upload className="w-4 h-4" />
              Add Images
            </button>
            {images.length > 0 && !result && (
              <button 
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                className="flex-1 sm:flex-none bg-[#F27D26] hover:bg-[#FF8E3D] text-white px-6 py-2 rounded-md text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-lg active:scale-95 min-h-[44px] disabled:opacity-50"
              >
                {isAnalyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Run Analysis
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-4 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
        {/* Hidden Input */}
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          className="hidden" 
          accept="image/*"
          multiple
        />

        {/* Left Column: Asset View */}
        <div className="lg:col-span-7 space-y-6">
          {/* Mode Selector */}
          <section className="bg-[#0F0F0F] border border-[#2A2A2A] rounded-xl p-2 flex gap-2">
            {(["Single", "Multi-Angle", "Before-After"] as const).map(mode => (
              <button
                key={mode}
                onClick={() => setInspectionMode(mode)}
                className={cn(
                  "flex-1 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all",
                  inspectionMode === mode ? "bg-[#F27D26] text-white shadow-lg" : "text-[#8E9299] hover:bg-[#1A1A1A]"
                )}
              >
                {mode}
              </button>
            ))}
          </section>

          <section 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={cn(
              "bg-[#0F0F0F] border rounded-xl overflow-hidden shadow-2xl relative group transition-all duration-300",
              isDragging ? "border-[#F27D26] scale-[1.01] bg-[#1A1A1A]" : "border-[#2A2A2A]",
              images.length === 0 && "aspect-video"
            )}
          >
            <div className="absolute top-4 left-4 z-10 flex gap-2">
              <span className="bg-black/60 backdrop-blur-md px-3 py-1 rounded text-[9px] md:text-[10px] font-mono uppercase border border-white/10">Asset Viewport</span>
              {images.length > 0 && <span className="bg-[#F27D26]/80 backdrop-blur-md px-3 py-1 rounded text-[9px] md:text-[10px] font-mono uppercase border border-white/10">{images.length} Frames Loaded</span>}
            </div>
            
            <div className={cn(
              "flex flex-wrap items-center justify-center relative bg-[#050505] min-h-[300px] p-4 gap-4",
              images.length === 0 && "cursor-pointer hover:bg-[#0A0A0A] transition-colors h-full"
            )} onClick={() => images.length === 0 && fileInputRef.current?.click()}>
              {images.length > 0 ? (
                <>
                  <div className={cn(
                    "grid gap-4 w-full h-full",
                    images.length === 1 ? "grid-cols-1" : 
                    images.length === 2 ? "grid-cols-2" : 
                    "grid-cols-2 md:grid-cols-3"
                  )}>
                    {images.map((img, i) => (
                      <div key={i} className="relative aspect-square md:aspect-video rounded-lg overflow-hidden border border-[#2A2A2A]">
                        <img src={img} alt={`Asset frame ${i}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <div className="absolute bottom-2 right-2 bg-black/60 px-2 py-0.5 rounded text-[8px] font-mono">FRAME_0{i+1}</div>
                      </div>
                    ))}
                  </div>
                  {isAnalyzing && (
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm flex flex-col items-center justify-center gap-4 z-30">
                      <Loader2 className="w-12 h-12 text-[#F27D26] animate-spin" />
                      <p className="text-sm font-mono uppercase tracking-widest animate-pulse">Processing Multi-Frame Context...</p>
                    </div>
                  )}
                  {/* Scanning Effect Overlay */}
                  {isAnalyzing && (
                    <motion.div 
                      initial={{ top: 0 }}
                      animate={{ top: '100%' }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                      className="absolute left-0 right-0 h-1 bg-[#F27D26] shadow-[0_0_15px_#F27D26] z-40"
                    />
                  )}
                </>
              ) : (
                <div className="text-center space-y-4 p-8">
                  <div className={cn(
                    "w-16 h-16 md:w-20 md:h-20 bg-[#1A1A1A] rounded-full flex items-center justify-center mx-auto border transition-all",
                    isDragging ? "border-[#F27D26] scale-110" : "border-[#2A2A2A] group-hover:border-[#F27D26]"
                  )}>
                    <Upload className={cn(
                      "w-6 h-6 md:w-8 md:h-8 transition-colors",
                      isDragging ? "text-[#F27D26]" : "text-[#4A4A4A] group-hover:text-[#F27D26]"
                    )} />
                  </div>
                  <div className="space-y-1">
                    <p className="text-base md:text-lg font-medium">Multi-Frame Context</p>
                    <p className="text-xs md:text-sm text-[#8E9299]">Drop up to 5 images for multi-angle analysis</p>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Inspection Summary */}
          <AnimatePresence>
            {result && (
              <motion.section 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[#0F0F0F] border border-[#2A2A2A] rounded-xl p-4 md:p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                  <div>
                    <h2 className="text-[10px] font-mono uppercase text-[#8E9299] tracking-widest mb-1">Inspection Summary</h2>
                    <p className="text-base md:text-lg font-medium leading-tight">{result.summary}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <div className={cn(
                      "px-4 py-1 rounded text-[10px] font-bold uppercase tracking-widest border",
                      result.isActionRequired ? "bg-red-500/10 text-red-500 border-red-500/20" : "bg-green-500/10 text-green-500 border-green-500/20"
                    )}>
                      {result.isActionRequired ? "Action Required" : "Asset Clear"}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] font-mono text-[#8E9299]">
                      <span>Confidence:</span>
                      <span className={cn(
                        "font-bold",
                        result.overallConfidence > 90 ? "text-green-500" : 
                        result.overallConfidence > 75 ? "text-orange-500" : "text-red-500"
                      )}>{result.overallConfidence}%</span>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[#2A2A2A] pt-4">
                  <div className="bg-[#151619] p-3 rounded-lg border border-[#2A2A2A]">
                    <p className="text-[9px] font-mono text-[#8E9299] uppercase mb-1">Asset ID</p>
                    <p className="text-xs md:text-sm font-mono truncate">{result.assetId}</p>
                  </div>
                  <div className="bg-[#151619] p-3 rounded-lg border border-[#2A2A2A]">
                    <p className="text-[9px] font-mono text-[#8E9299] uppercase mb-1">Mode</p>
                    <p className="text-xs md:text-sm font-mono">{result.inspectionMode}</p>
                  </div>
                  <div className="bg-[#151619] p-3 rounded-lg border border-[#2A2A2A]">
                    <p className="text-[9px] font-mono text-[#8E9299] uppercase mb-1">Defects</p>
                    <p className="text-xs md:text-sm font-mono">{result.defects.length} Detected</p>
                  </div>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>

        {/* Right Column: Defects & Actions */}
        <div className="lg:col-span-5 space-y-6">
          {/* Defects List */}
          <section className="bg-[#0F0F0F] border border-[#2A2A2A] rounded-xl flex flex-col h-full max-h-[600px]">
            <div className="p-4 border-b border-[#2A2A2A] flex justify-between items-center">
              <h2 className="text-[10px] font-mono uppercase tracking-widest flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#F27D26]" />
                Neural Detection Log
              </h2>
              {result && <span className="text-[10px] font-mono text-[#8E9299]">{result.defects.length} Items</span>}
            </div>
            
            <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
              {!result && !isAnalyzing && (
                <div className="h-40 flex items-center justify-center text-[#4A4A4A] text-sm italic">
                  Waiting for neural scan...
                </div>
              )}
              
              {isAnalyzing && (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-24 bg-[#1A1A1A] rounded-lg animate-pulse" />
                  ))}
                </div>
              )}

              {result?.defects.map((defect, idx) => (
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  key={idx} 
                  className={cn(
                    "bg-[#151619] border p-4 rounded-lg transition-colors group relative overflow-hidden",
                    defect.needsHumanReview ? "border-yellow-500/30" : "border-[#2A2A2A] hover:border-[#F27D26]/50"
                  )}
                >
                  {defect.needsHumanReview && (
                    <div className="absolute top-0 right-0 bg-yellow-500 text-black text-[7px] font-bold px-2 py-0.5 rounded-bl uppercase tracking-tighter">
                      Human Review Required
                    </div>
                  )}
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-[#F27D26] text-sm">{defect.type}</h3>
                    <div className="flex flex-col items-end gap-1">
                      <span className={cn(
                        "text-[8px] px-2 py-0.5 rounded font-bold uppercase tracking-tighter",
                        defect.severity === DefectSeverity.CRITICAL ? "bg-red-500 text-white" :
                        defect.severity === DefectSeverity.MAJOR ? "bg-orange-500 text-white" :
                        "bg-blue-500 text-white"
                      )}>
                        {defect.severity}
                      </span>
                      <span className={cn(
                        "text-[8px] font-mono",
                        defect.confidence > 90 ? "text-green-500" : "text-yellow-500"
                      )}>CONF: {defect.confidence}%</span>
                    </div>
                  </div>
                  <p className="text-xs text-[#8E9299] leading-relaxed mb-3">{defect.description}</p>
                  <div className="flex items-center gap-2 text-[10px] font-mono text-[#4A4A4A]">
                    <MapPin className="w-3 h-3" />
                    <span>LOC: {defect.location}</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>

          {/* Action Panel: Vendor Procurement */}
          <AnimatePresence>
            {result?.isActionRequired && (
              <motion.section 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-[#0F0F0F] border border-[#F27D26]/30 rounded-xl overflow-hidden shadow-[0_0_30px_rgba(242,125,38,0.1)]"
              >
                <div className="bg-[#F27D26]/10 p-4 border-b border-[#F27D26]/20 flex items-center justify-between">
                  <h2 className="text-[10px] font-mono uppercase tracking-widest flex items-center gap-2 text-[#F27D26]">
                    <Truck className="w-4 h-4" />
                    Automated Procurement
                  </h2>
                  {isSearchingVendors && <RefreshCw className="w-3 h-3 animate-spin text-[#F27D26]" />}
                </div>

                <div className="p-4 space-y-4">
                  {isSearchingVendors ? (
                    <div className="space-y-3">
                      <p className="text-[10px] font-mono text-[#8E9299] uppercase animate-pulse">Scanning local repair network...</p>
                      <div className="h-24 bg-[#1A1A1A] rounded animate-pulse" />
                    </div>
                  ) : (
                    <>
                      <p className="text-[11px] text-[#8E9299] italic leading-relaxed">Critical defect detected. AI has identified the following local vendors capable of immediate repair.</p>
                      <div className="space-y-2">
                        {vendors.map((vendor, idx) => (
                          <button 
                            key={idx}
                            onClick={() => handleGenerateWorkOrder(vendor)}
                            className={cn(
                              "w-full text-left p-3 rounded-lg border transition-all flex justify-between items-center group min-h-[60px]",
                              selectedVendor?.name === vendor.name 
                                ? "bg-[#F27D26] border-[#F27D26] text-white shadow-lg" 
                                : "bg-[#1A1A1A] border-[#2A2A2A] hover:border-[#F27D26]/50"
                            )}
                          >
                            <div className="space-y-1 flex-1 pr-4">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-sm">{vendor.name}</span>
                                <div className="flex items-center gap-1 text-[9px] bg-black/20 px-1.5 py-0.5 rounded">
                                  <Star className="w-2.5 h-2.5 text-yellow-500 fill-yellow-500" />
                                  <span>{vendor.rating}</span>
                                </div>
                              </div>
                              <p className={cn("text-[10px] font-mono line-clamp-1", selectedVendor?.name === vendor.name ? "text-white/70" : "text-[#8E9299]")}>{vendor.address}</p>
                              {vendor.mapsUrl && (
                                <a 
                                  href={vendor.mapsUrl} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className={cn(
                                    "text-[9px] underline flex items-center gap-1 mt-1 w-fit",
                                    selectedVendor?.name === vendor.name ? "text-white/80" : "text-[#F27D26]"
                                  )}
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <MapPin className="w-2 h-2" />
                                  View on Google Maps
                                </a>
                              )}
                            </div>
                            <ChevronRight className={cn("w-4 h-4 transition-transform group-hover:translate-x-1 shrink-0", selectedVendor?.name === vendor.name ? "text-white" : "text-[#4A4A4A]")} />
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </motion.section>
            )}
          </AnimatePresence>

          {/* Work Order Draft */}
          <AnimatePresence>
            {workOrder && (
              <motion.section 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[#1A1A1A] border border-[#2A2A2A] rounded-xl p-5 md:p-6 space-y-4 relative overflow-hidden shadow-2xl"
              >
                <div className="absolute top-0 right-0 p-2">
                  <div className="bg-blue-500/20 text-blue-400 text-[8px] font-bold uppercase px-2 py-0.5 rounded border border-blue-500/30">
                    Draft Generated
                  </div>
                </div>
                
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-[#2A2A2A] rounded flex items-center justify-center border border-[#3A3A3A]">
                    <FileText className="w-5 h-5 text-[#F27D26]" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-tight">Work Order #{workOrder.id}</h3>
                    <p className="text-[9px] font-mono text-[#8E9299]">ERP STAGING AREA</p>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex justify-between border-b border-[#2A2A2A] pb-2">
                    <span className="text-[#8E9299]">Vendor</span>
                    <span className="font-medium text-right">{workOrder.vendorName}</span>
                  </div>
                  <div className="flex justify-between border-b border-[#2A2A2A] pb-2">
                    <span className="text-[#8E9299]">Priority</span>
                    <span className={cn(
                      "font-bold uppercase tracking-tighter",
                      workOrder.priority === "Urgent" ? "text-red-500" : "text-orange-500"
                    )}>{workOrder.priority}</span>
                  </div>
                  <div className="flex justify-between border-b border-[#2A2A2A] pb-2">
                    <span className="text-[#8E9299]">Est. Cost</span>
                    <span className="font-mono text-[#F27D26]">{workOrder.estimatedCost}</span>
                  </div>
                  <div className="pt-2">
                    <p className="text-[10px] font-mono text-[#8E9299] uppercase mb-1">Description</p>
                    <p className="text-[#E4E3E0] leading-relaxed text-xs">{workOrder.description}</p>
                  </div>
                </div>

                <button className="w-full bg-white text-black hover:bg-[#E4E3E0] py-4 rounded font-bold text-xs uppercase tracking-widest transition-all mt-4 shadow-xl active:scale-[0.98] min-h-[44px]">
                  Approve & Dispatch to ERP
                </button>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer / Status Bar */}
      <footer className="fixed bottom-0 left-0 right-0 bg-[#0F0F0F] border-t border-[#2A2A2A] px-4 md:px-6 py-2 flex flex-col md:flex-row justify-between items-center text-[8px] md:text-[9px] font-mono text-[#4A4A4A] uppercase tracking-widest gap-2 z-50">
        <div className="flex gap-4 md:gap-6">
          <span>LATENCY: 142ms</span>
          <span className="hidden sm:inline">MODEL: GEMINI-3-FLASH</span>
          <span>REGION: ASIA-SE1</span>
        </div>
        <div className="flex gap-4 items-center">
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 bg-green-500 rounded-full" />
            <span>ERP SYNC ACTIVE</span>
          </div>
          <span className="hidden sm:inline">© 2026 VISIONACTION SYSTEMS</span>
        </div>
      </footer>

      {/* Error Toast */}
      <AnimatePresence>
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-20 md:bottom-12 left-1/2 -translate-x-1/2 bg-red-500 text-white px-6 py-3 rounded-full shadow-2xl flex items-center gap-3 z-[100] w-[90%] max-w-md"
          >
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span className="text-sm font-medium truncate">{error}</span>
            <button onClick={() => setError(null)} className="ml-auto hover:opacity-70 p-1">✕</button>
          </motion.div>
        )}
      </AnimatePresence>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #2A2A2A;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #F27D26;
        }
        @media (max-width: 640px) {
          .custom-scrollbar::-webkit-scrollbar {
            width: 2px;
          }
        }
      `}} />
    </div>
  );
}

