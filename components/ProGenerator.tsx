import React, { useState, useEffect } from 'react';
import { Loader2, Image as ImageIcon, CheckCircle2, AlertTriangle, Key } from 'lucide-react';
import { generateProImage } from '../services/gemini';
import { ImageSize } from '../types';

const SIZES = [
  { id: ImageSize.SIZE_1K, label: '1K (Standard)' },
  { id: ImageSize.SIZE_2K, label: '2K (High Res)' },
  { id: ImageSize.SIZE_4K, label: '4K (Ultra HD)' },
];

const ProGenerator: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [selectedSize, setSelectedSize] = useState<ImageSize>(ImageSize.SIZE_1K);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [checkingKey, setCheckingKey] = useState(true);

  // Check for API key on mount
  useEffect(() => {
    const checkKey = async () => {
      try {
        if (window.aistudio && window.aistudio.hasSelectedApiKey) {
          const hasKey = await window.aistudio.hasSelectedApiKey();
          setHasApiKey(hasKey);
        } else {
          // Fallback if not running in the specific environment that supports this
          console.warn('AI Studio API not detected');
          // We assume true for development if not in the specific iframe context, 
          // or false if we want to enforce the flow. The instructions imply a strict environment.
          // Let's assume false to show the button if the method exists, else maybe it's not supported.
          // For this specific task, we implement the check.
          setHasApiKey(false); 
        }
      } catch (e) {
        console.error('Error checking API key', e);
        setHasApiKey(false);
      } finally {
        setCheckingKey(false);
      }
    };
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    try {
      if (window.aistudio && window.aistudio.openSelectKey) {
        await window.aistudio.openSelectKey();
        // Assume success as per instructions (race condition mitigation)
        setHasApiKey(true);
        setError(null);
      }
    } catch (e) {
      console.error("Failed to open key selector", e);
      setError("Failed to open API key selector.");
    }
  };

  const handleGenerate = async () => {
    if (!prompt) return;

    setIsGenerating(true);
    setError(null);

    // Re-instantiate service inside to ensure fresh key usage
    try {
      const result = await generateProImage(prompt, selectedSize);
      setGeneratedImage(result);
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes('Requested entity was not found') || err.message?.includes('404')) {
        setHasApiKey(false);
        setError('API Key invalid or not found. Please select a key again.');
      } else {
        setError(err.message || 'Generation failed. Please try again.');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  if (checkingKey) {
    return <div className="flex h-full items-center justify-center text-slate-400"><Loader2 className="w-6 h-6 animate-spin" /></div>;
  }

  return (
    <div className="max-w-5xl mx-auto h-full flex flex-col gap-8">
      
      {/* Header / Config */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-8 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <ImageIcon className="text-brand-400" />
              Pro Image Generator
            </h2>
            <p className="text-slate-400 mt-1">Powered by <span className="text-brand-300 font-medium">Gemini 3 Pro Image Preview</span></p>
          </div>
          
          <div className="flex items-center gap-3">
             {!hasApiKey ? (
               <button 
                 onClick={handleSelectKey}
                 className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 px-4 py-2 rounded-lg transition-colors text-sm font-medium"
               >
                 <Key className="w-4 h-4" /> Select API Key
               </button>
             ) : (
                <div className="flex items-center gap-2 text-green-400 text-sm bg-green-400/10 px-3 py-1.5 rounded-full border border-green-400/20">
                  <CheckCircle2 className="w-4 h-4" /> Key Active
                </div>
             )}
          </div>
        </div>

        {!hasApiKey ? (
          <div className="bg-amber-900/20 border border-amber-900/50 rounded-xl p-6 text-center max-w-lg mx-auto my-8">
            <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-amber-200 mb-2">Billing Account Required</h3>
            <p className="text-amber-200/70 text-sm mb-4">
              To use the Pro Image Generation model (Gemini 3 Pro), you must select a paid GCP project API key.
            </p>
            <button 
              onClick={handleSelectKey}
              className="bg-amber-600 hover:bg-amber-500 text-white font-bold py-2 px-6 rounded-lg transition-colors"
            >
              Select Paid API Key
            </button>
            <p className="mt-4 text-xs text-slate-500">
              Read more about <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-brand-400 hover:underline">Gemini API Billing</a>.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
             {/* Prompt Input */}
             <div>
               <label className="block text-sm font-medium text-slate-300 mb-2">Prompt</label>
               <textarea
                 value={prompt}
                 onChange={(e) => setPrompt(e.target.value)}
                 placeholder="Describe the image you want to generate in detail..."
                 className="w-full h-24 bg-slate-950 border border-slate-700 rounded-xl p-4 text-slate-200 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 focus:outline-none transition-all resize-none"
               />
             </div>

             {/* Settings Row */}
             <div className="flex flex-col sm:flex-row gap-6 items-end">
               <div className="flex-1">
                 <label className="block text-sm font-medium text-slate-300 mb-2">Resolution</label>
                 <div className="grid grid-cols-3 gap-2">
                   {SIZES.map((size) => (
                     <button
                       key={size.id}
                       onClick={() => setSelectedSize(size.id)}
                       className={`py-2 px-3 rounded-lg text-sm font-medium border transition-all ${
                         selectedSize === size.id 
                           ? 'bg-brand-600/20 border-brand-500 text-brand-300' 
                           : 'bg-slate-950 border-slate-700 text-slate-400 hover:border-slate-500'
                       }`}
                     >
                       {size.label}
                     </button>
                   ))}
                 </div>
               </div>
               
               <button
                 onClick={handleGenerate}
                 disabled={!prompt || isGenerating}
                 className="w-full sm:w-auto px-8 py-2.5 bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-400 hover:to-brand-500 text-white font-bold rounded-xl shadow-lg shadow-brand-900/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all"
               >
                 {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImageIcon className="w-5 h-5" />}
                 Generate 4K Image
               </button>
             </div>
             
             {error && (
               <div className="p-3 bg-red-900/20 border border-red-900/50 rounded-lg text-red-300 text-sm flex items-center gap-2">
                 <AlertTriangle className="w-4 h-4 shrink-0" />
                 {error}
               </div>
             )}
          </div>
        )}
      </div>

      {/* Result Display */}
      {generatedImage && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 shadow-xl flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-500">
           <div className="w-full flex justify-between items-center mb-4 px-2">
             <h3 className="font-semibold text-slate-300">Generated Result</h3>
             <a 
               href={generatedImage} 
               download={`generated-${selectedSize}.png`}
               className="text-brand-400 hover:text-brand-300 text-sm font-medium flex items-center gap-1"
             >
               Download <ImageIcon className="w-4 h-4" />
             </a>
           </div>
           <div className="rounded-xl overflow-hidden shadow-2xl bg-black w-full max-h-[600px] flex items-center justify-center">
             <img src={generatedImage} alt="Generated 3 Pro Result" className="max-w-full max-h-[600px] object-contain" />
           </div>
        </div>
      )}
    </div>
  );
};

export default ProGenerator;
