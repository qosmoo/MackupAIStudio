import React, { useState } from 'react';
import { Layout, Image, Palette, ShoppingBag } from 'lucide-react';
import { AppTab } from './types';
import MockupGenerator from './components/MockupGenerator';
import ImageEditor from './components/ImageEditor';
import ProGenerator from './components/ProGenerator';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.MOCKUP);
  // Shared state to pass an image from mockup to editor
  const [editorInitialImage, setEditorInitialImage] = useState<string | null>(null);

  const handleMockupGenerated = (imageUrl: string) => {
    setEditorInitialImage(imageUrl);
    setActiveTab(AppTab.EDITOR);
  };

  const renderContent = () => {
    switch (activeTab) {
      case AppTab.MOCKUP:
        return <MockupGenerator onImageGenerated={handleMockupGenerated} />;
      case AppTab.EDITOR:
        return <ImageEditor initialImage={editorInitialImage} />;
      case AppTab.GENERATOR:
        return <ProGenerator />;
      default:
        return <MockupGenerator onImageGenerated={handleMockupGenerated} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-brand-500 selection:text-white">
      {/* Navbar */}
      <nav className="h-16 border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto h-full px-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-brand-500 p-2 rounded-lg text-slate-900 shadow-lg shadow-brand-500/20">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-brand-300 to-brand-500">
              MockupAI Studio
            </h1>
          </div>
          
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 overflow-x-auto">
            <button
              onClick={() => setActiveTab(AppTab.MOCKUP)}
              className={`px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === AppTab.MOCKUP ? 'bg-slate-800 text-white shadow-sm ring-1 ring-white/10' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}`}
            >
              <ShoppingBag className="w-4 h-4" /> 
              <span className="hidden sm:inline">Mockups</span>
            </button>
            <button
              onClick={() => setActiveTab(AppTab.EDITOR)}
              className={`px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === AppTab.EDITOR ? 'bg-slate-800 text-white shadow-sm ring-1 ring-white/10' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}`}
            >
              <Palette className="w-4 h-4" /> 
              <span className="hidden sm:inline">Editor</span>
            </button>
            <button
              onClick={() => setActiveTab(AppTab.GENERATOR)}
              className={`px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === AppTab.GENERATOR ? 'bg-slate-800 text-white shadow-sm ring-1 ring-white/10' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'}`}
            >
              <Image className="w-4 h-4" /> 
              <span className="hidden sm:inline">Pro Generator</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 container mx-auto p-4 md:p-6 overflow-hidden">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;