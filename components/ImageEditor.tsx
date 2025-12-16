import React, { useState, useRef, useEffect } from 'react';
import { Upload, Loader2, Sparkles, AlertCircle, Download, ArrowRight } from 'lucide-react';
import { editImage, fileToGenerativePart } from '../services/gemini';

interface ImageEditorProps {
  initialImage?: string | null;
}

const ImageEditor: React.FC<ImageEditorProps> = ({ initialImage }) => {
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialImage) {
      setSourceImage(initialImage);
      setResultImage(null);
    }
  }, [initialImage]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const base64 = await fileToGenerativePart(file);
      // Since fileToGenerativePart returns just the base64 string, we need to prepend the data url part for display
      // However, fileToGenerativePart implementation in gemini.ts returns just the raw base64.
      // So for display we use object URL or prepend. Let's stick to consistent data URI format.
      const displayUrl = `data:${file.type};base64,${base64}`;
      setSourceImage(displayUrl);
      setResultImage(null);
    }
  };

  const handleEdit = async () => {
    if (!sourceImage || !prompt) return;

    setIsProcessing(true);
    setError(null);

    try {
      // sourceImage is a full Data URI, we need to strip the prefix for the API call if the service doesn't handle it
      // Our editImage service expects the raw base64 data for inlineData if we want to be safe, 
      // OR we can just pass the raw base64. 
      // Let's strip the prefix here.
      const base64Data = sourceImage.split(',')[1];
      const result = await editImage(base64Data, prompt);
      setResultImage(result);
    } catch (err: any) {
      setError(err.message || "Failed to edit image");
    } finally {
      setIsProcessing(false);
    }
  };

  // Allow setting the result as the new source to chain edits
  const handleUseResultAsSource = () => {
    if (resultImage) {
      setSourceImage(resultImage);
      setResultImage(null);
      setPrompt('');
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full min-h-[500px]">
        {/* Source Column */}
        <div className="flex flex-col gap-4">
          <div className="bg-slate-900 rounded-xl border border-slate-800 p-4 flex-1 flex flex-col">
            <h3 className="text-lg font-semibold mb-3 flex items-center gap-2 text-slate-300">
              <Upload className="w-4 h-4" /> Source Image
            </h3>
            
            <div className="flex-1 bg-slate-950 rounded-lg border-2 border-dashed border-slate-800 relative flex items-center justify-center overflow-hidden group">
              {sourceImage ? (
                <>
                  <img src={sourceImage} alt="Source" className="max-w-full max-h-full object-contain" />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-white/10 hover:bg-white/20 backdrop-blur text-white px-4 py-2 rounded-full text-sm font-medium"
                    >
                      Change Image
                    </button>
                  </div>
                </>
              ) : (
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="cursor-pointer flex flex-col items-center text-slate-500 p-6 text-center"
                >
                  <Upload className="w-8 h-8 mb-2 opacity-50" />
                  <p>Upload an image to edit</p>
                </div>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*"
                onChange={handleFileChange}
              />
            </div>
          </div>

          <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
            <label className="block text-sm text-slate-400 mb-2">Instructions (Gemini 2.5 Flash)</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. 'Add a retro filter', 'Remove the background'"
                className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 focus:border-brand-500 focus:outline-none text-white"
                onKeyDown={(e) => e.key === 'Enter' && handleEdit()}
              />
              <button
                onClick={handleEdit}
                disabled={!sourceImage || !prompt || isProcessing}
                className="bg-brand-500 hover:bg-brand-400 text-white px-6 py-2 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
              </button>
            </div>
            {error && <p className="mt-2 text-red-400 text-sm flex items-center gap-1"><AlertCircle className="w-4 h-4" /> {error}</p>}
          </div>
        </div>

        {/* Result Column */}
        <div className="flex flex-col bg-slate-900 rounded-xl border border-slate-800 p-4">
          <h3 className="text-lg font-semibold mb-3 flex items-center gap-2 text-slate-300">
            <Sparkles className="w-4 h-4 text-brand-400" /> Result
          </h3>
          
          <div className="flex-1 bg-slate-950 rounded-lg border border-slate-800 flex items-center justify-center overflow-hidden relative">
            {resultImage ? (
              <img src={resultImage} alt="Edited Result" className="max-w-full max-h-full object-contain" />
            ) : (
              <div className="text-center text-slate-600">
                <p>The edited image will appear here</p>
              </div>
            )}
          </div>

          {resultImage && (
             <div className="mt-4 flex gap-3 justify-end">
               <button 
                 onClick={handleUseResultAsSource}
                 className="flex items-center gap-2 px-4 py-2 text-sm bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg transition-colors"
               >
                 Use as Input <ArrowRight className="w-4 h-4" />
               </button>
               <a 
                 href={resultImage} 
                 download="edited-image.png"
                 className="flex items-center gap-2 px-4 py-2 text-sm bg-brand-500 hover:bg-brand-400 text-white rounded-lg transition-colors shadow-lg shadow-brand-900/20"
               >
                 <Download className="w-4 h-4" /> Download
               </a>
             </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ImageEditor;
