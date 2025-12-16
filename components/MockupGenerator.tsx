import React, { useState, useRef, useEffect } from 'react';
import { Upload, Loader2, RefreshCw, Wand2, RotateCw, Scaling, Palette } from 'lucide-react';
import { generateMockup, fileToGenerativePart } from '../services/gemini';

interface MockupGeneratorProps {
  onImageGenerated: (imgUrl: string) => void;
}

const PRODUCTS = [
  { id: 'mug', label: 'Ceramic Mug', icon: '☕' },
  { id: 'tshirt', label: 'Cotton T-Shirt', icon: '👕' },
  { id: 'hat', label: 'Baseball Cap', icon: '🧢' },
  { id: 'phone', label: 'Phone Case', icon: '📱' },
  { id: 'tote', label: 'Canvas Tote Bag', icon: '👜' },
  { id: 'notebook', label: 'Spiral Notebook', icon: '📓' },
];

const MockupGenerator: React.FC<MockupGeneratorProps> = ({ onImageGenerated }) => {
  // Logo State
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  
  // Transform State
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [tintColor, setTintColor] = useState('#000000');
  const [applyTint, setApplyTint] = useState(false);

  // Generation State
  const [selectedProduct, setSelectedProduct] = useState(PRODUCTS[0].id);
  const [customPrompt, setCustomPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setLogoFile(file);
      const url = URL.createObjectURL(file);
      setLogoPreview(url);
      setGeneratedImage(null);
      // Reset transforms on new file
      setScale(1);
      setRotation(0);
      setApplyTint(false);
    }
  };

  const getProcessedLogoBase64 = async (): Promise<string> => {
    if (!logoFile) throw new Error("No logo selected");

    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          reject(new Error("Could not get canvas context"));
          return;
        }

        // Create a square canvas large enough to hold the rotated image
        // 1024x1024 is a good standard size for the AI input
        const size = 1024;
        canvas.width = size;
        canvas.height = size;

        // Clear canvas
        ctx.clearRect(0, 0, size, size);

        ctx.save();
        // Move to center
        ctx.translate(size / 2, size / 2);
        // Rotate
        ctx.rotate((rotation * Math.PI) / 180);
        // Scale
        ctx.scale(scale, scale);
        
        // Draw image centered
        // Calculate aspect ratio fit
        const maxSize = size * 0.8; // Use 80% of canvas for the base image at scale 1
        const ratio = Math.min(maxSize / img.width, maxSize / img.height);
        const drawWidth = img.width * ratio;
        const drawHeight = img.height * ratio;
        
        ctx.drawImage(img, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
        
        // Apply tint if enabled (Composite operation 'source-in' keeps the alpha but fills color)
        if (applyTint) {
          ctx.globalCompositeOperation = 'source-in';
          ctx.fillStyle = tintColor;
          ctx.fillRect(-size/2, -size/2, size, size);
        }
        
        ctx.restore();

        // Get Data URL and strip prefix to return raw base64
        const dataUrl = canvas.toDataURL('image/png');
        resolve(dataUrl.split(',')[1]);
      };
      img.onerror = (e) => reject(e);
      img.src = URL.createObjectURL(logoFile);
    });
  };

  const handleGenerate = async () => {
    if (!logoFile) return;

    setIsGenerating(true);
    setError(null);

    try {
      // Process the logo with current transforms
      const processedLogoBase64 = await getProcessedLogoBase64();
      
      const productLabel = PRODUCTS.find(p => p.id === selectedProduct)?.label || 'Product';
      const resultUrl = await generateMockup(processedLogoBase64, productLabel, customPrompt);
      setGeneratedImage(resultUrl);
    } catch (err: any) {
      setError(err.message || 'Failed to generate mockup');
    } finally {
      setIsGenerating(false);
    }
  };

  const transferToEditor = () => {
    if (generatedImage) {
      onImageGenerated(generatedImage);
    }
  };

  // Preview Style for the UI
  const previewStyle = logoPreview ? {
    backgroundImage: `url(${logoPreview})`,
    backgroundSize: 'contain',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    transform: `rotate(${rotation}deg) scale(${scale})`,
    filter: applyTint ? `drop-shadow(0 10000px 0 ${tintColor})` : 'none', // CSS trick for preview tinting (visual approximation)
  } : {};

  // For the tint preview hack: drop-shadow with huge offset is a common way to solid-color a PNG in CSS 
  // without losing transparency, but `mask` is better. However, inline styles are tricky with masks.
  // Since we are processing the real image with Canvas, the CSS preview just needs to look "close enough".
  // A better CSS preview for tinting:
  // Using a mask-image with background-color.
  const MaskedPreview = () => (
    <div 
      className="w-full h-full transition-transform"
      style={{
        transform: `rotate(${rotation}deg) scale(${scale})`
      }}
    >
      <div 
        className="w-full h-full"
        style={{
          maskImage: `url(${logoPreview})`,
          maskSize: 'contain',
          maskPosition: 'center',
          maskRepeat: 'no-repeat',
          WebkitMaskImage: `url(${logoPreview})`,
          WebkitMaskSize: 'contain',
          WebkitMaskPosition: 'center',
          WebkitMaskRepeat: 'no-repeat',
          backgroundColor: applyTint ? tintColor : 'transparent',
        }}
      >
        {/* If not tinted, we show the original image inside this container if we weren't using mask. 
            Actually, if not tinted, we shouldn't use mask approach. */}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col lg:flex-row gap-8 h-full max-h-[calc(100vh-100px)]">
      {/* Controls Column */}
      <div className="flex-1 space-y-6 overflow-y-auto pr-2 custom-scrollbar">
        
        {/* 1. Upload & Edit */}
        <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Upload className="w-5 h-5 text-brand-400" />
            1. Logo & Settings
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Upload Area */}
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-colors aspect-square relative overflow-hidden ${logoFile ? 'border-brand-500 bg-brand-500/5' : 'border-slate-700 hover:border-slate-500 hover:bg-slate-800'}`}
            >
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*"
                onChange={handleFileChange}
              />
              
              {logoPreview ? (
                <div className="w-full h-full relative flex items-center justify-center p-4">
                  {/* Preview Container */}
                  <div className="relative w-full h-full">
                     {applyTint ? (
                       <MaskedPreview />
                     ) : (
                       <img 
                         src={logoPreview} 
                         alt="Preview" 
                         className="w-full h-full object-contain transition-transform"
                         style={{ transform: `rotate(${rotation}deg) scale(${scale})` }}
                       />
                     )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center text-slate-400">
                  <Upload className="w-8 h-8 mb-2" />
                  <span className="text-sm">Upload Logo</span>
                </div>
              )}
              
              {logoFile && (
                <div className="absolute bottom-2 right-2 bg-black/60 text-xs px-2 py-1 rounded text-white backdrop-blur-sm">
                  Click to change
                </div>
              )}
            </div>

            {/* Editing Tools */}
            <div className="space-y-5">
              <div>
                <div className="flex justify-between text-xs text-slate-400 mb-2">
                  <span className="flex items-center gap-1"><Scaling className="w-3 h-3" /> Size</span>
                  <span>{Math.round(scale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="2"
                  step="0.1"
                  value={scale}
                  onChange={(e) => setScale(parseFloat(e.target.value))}
                  className="w-full accent-brand-500 h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                  disabled={!logoFile}
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-400 mb-2">
                  <span className="flex items-center gap-1"><RotateCw className="w-3 h-3" /> Rotation</span>
                  <span>{rotation}°</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="360"
                  step="1"
                  value={rotation}
                  onChange={(e) => setRotation(parseInt(e.target.value))}
                  className="w-full accent-brand-500 h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer"
                  disabled={!logoFile}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="flex items-center gap-1 text-xs text-slate-400"><Palette className="w-3 h-3" /> Recolor Logo</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={applyTint}
                      onChange={(e) => setApplyTint(e.target.checked)}
                      disabled={!logoFile}
                    />
                    <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-brand-500"></div>
                  </label>
                </div>
                {applyTint && (
                  <div className="flex items-center gap-2">
                     <input 
                        type="color" 
                        value={tintColor}
                        onChange={(e) => setTintColor(e.target.value)}
                        className="h-8 w-12 bg-transparent rounded border-0 cursor-pointer"
                     />
                     <span className="text-xs text-slate-400 font-mono">{tintColor}</span>
                  </div>
                )}
                <p className="text-[10px] text-slate-500 mt-1">
                  *Recolor works best with transparent PNGs.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Choose Product */}
        <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <span className="text-2xl">🛍️</span>
            2. Choose Product
          </h2>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
            {PRODUCTS.map((prod) => (
              <button
                key={prod.id}
                onClick={() => setSelectedProduct(prod.id)}
                className={`p-3 rounded-lg flex flex-col items-center justify-center gap-2 transition-all border ${selectedProduct === prod.id ? 'bg-brand-600/20 border-brand-500 text-brand-300' : 'bg-slate-800 border-transparent text-slate-400 hover:bg-slate-700'}`}
              >
                <span className="text-2xl">{prod.icon}</span>
                <span className="text-xs font-medium">{prod.label}</span>
              </button>
            ))}
          </div>

          <div className="mb-4">
            <label className="block text-sm text-slate-400 mb-1">Custom Details (Optional)</label>
            <input
              type="text"
              placeholder="e.g. 'lifestyle shot on a table', 'studio lighting'"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-2 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>

          <button
            onClick={handleGenerate}
            disabled={!logoFile || isGenerating}
            className="w-full py-3 bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-400 hover:to-brand-500 text-white font-bold rounded-lg shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
            Generate Mockup
          </button>
          
          {error && <p className="mt-3 text-red-400 text-sm text-center">{error}</p>}
        </div>
      </div>

      {/* Preview Column */}
      <div className="flex-[1.5] bg-slate-900 rounded-2xl border border-slate-800 p-2 flex items-center justify-center relative overflow-hidden min-h-[400px]">
        {generatedImage ? (
          <div className="relative group w-full h-full flex flex-col items-center justify-center">
            <img src={generatedImage} alt="Mockup Result" className="max-w-full max-h-[600px] object-contain rounded-lg shadow-2xl" />
            <div className="absolute bottom-6 flex gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
              <a 
                href={generatedImage} 
                download={`mockup-${selectedProduct}.png`}
                className="bg-white/10 hover:bg-white/20 backdrop-blur text-white px-4 py-2 rounded-full text-sm font-medium border border-white/20"
              >
                Download
              </a>
              <button 
                onClick={transferToEditor}
                className="bg-brand-500 hover:bg-brand-400 text-white px-4 py-2 rounded-full text-sm font-medium shadow-lg"
              >
                Edit in Editor
              </button>
            </div>
          </div>
        ) : (
          <div className="text-center text-slate-500 max-w-sm">
            <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <RefreshCw className="w-8 h-8 opacity-20" />
            </div>
            <p className="text-lg font-medium mb-1">No Mockup Generated Yet</p>
            <p className="text-sm">Customize your logo on the left and click generate.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MockupGenerator;