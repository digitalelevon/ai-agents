import React from 'react';
import { Phone, PhoneOff, Mic, ShoppingBag } from 'lucide-react';
import { useGeminiLive } from './hooks/useGeminiLive';
import AudioVisualizer from './components/AudioVisualizer';
import ProductList from './components/ProductList';
import { PRODUCTS } from './constants';

const App: React.FC = () => {
  const { status, isSpeaking, error, connect, disconnect } = useGeminiLive();

  const handleToggleCall = () => {
    if (status === 'connected' || status === 'connecting') {
      disconnect();
    } else {
      connect();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="bg-orange-600 p-2 rounded-lg text-white">
              <ShoppingBag size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800 tracking-tight">Mercado Gadgets</h1>
              <p className="text-xs text-slate-500">Calicut Store • 9AM - 9PM</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <div className={`h-2 w-2 rounded-full ${status === 'connected' ? 'bg-green-500' : 'bg-slate-300'}`}></div>
            <span className="text-sm font-medium text-slate-600 hidden sm:block">
              {status === 'connected' ? 'Speaking with Sinan' : 'Offline'}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow max-w-4xl mx-auto w-full px-4 py-6 space-y-8">
        
        {/* Call to Action Section */}
        <section className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 sm:p-10 text-center shadow-xl relative overflow-hidden text-white">
            <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500 rounded-full opacity-10 -translate-y-1/2 translate-x-1/2 blur-3xl"></div>
            
            <div className="relative z-10 flex flex-col items-center">
                <div className="mb-4">
                  <h2 className="text-2xl sm:text-3xl font-bold mb-2">
                    Need help deciding?
                  </h2>
                  <p className="text-slate-300 mb-6 max-w-lg mx-auto">
                    Talk to our store owner <strong>Sinan</strong>. He speaks <strong>Malayalam</strong> and takes orders directly.
                  </p>
                </div>

                {/* Error Message */}
                {error && (
                  <div className="bg-red-500/10 border border-red-500/50 text-red-200 px-4 py-2 rounded-lg mb-6 text-sm">
                    {error}
                  </div>
                )}

                {/* Call Button Area */}
                <div className="flex flex-col items-center space-y-4">
                   <button
                    onClick={handleToggleCall}
                    disabled={status === 'connecting'}
                    className={`
                      relative group flex items-center space-x-3 px-8 py-4 rounded-full text-lg font-bold transition-all transform active:scale-95
                      ${status === 'connected' 
                        ? 'bg-red-500 hover:bg-red-600 text-white shadow-red-500/30' 
                        : 'bg-orange-500 hover:bg-orange-600 text-white shadow-orange-500/30 shadow-lg'}
                      ${status === 'connecting' ? 'opacity-70 cursor-wait' : ''}
                    `}
                  >
                    {status === 'connecting' ? (
                       <span className="flex items-center">Connecting...</span>
                    ) : status === 'connected' ? (
                      <>
                        <PhoneOff size={24} />
                        <span>End Call</span>
                      </>
                    ) : (
                      <>
                        <Phone size={24} className={status === 'disconnected' ? 'animate-bounce' : ''} />
                        <span>Call Sinan</span>
                      </>
                    )}
                  </button>
                  
                  {/* Visualizer when active */}
                  <div className="h-12 flex items-center justify-center w-full max-w-[200px]">
                    {status === 'connected' ? (
                       <div className="flex flex-col items-center">
                          <AudioVisualizer isActive={isSpeaking} barColor="bg-orange-400" />
                          <span className="text-xs text-slate-400 mt-1">
                            {isSpeaking ? 'Sinan is speaking...' : 'Listening...'}
                          </span>
                       </div>
                    ) : (
                       <span className="text-xs text-slate-500">Tap to speak</span>
                    )}
                  </div>
                </div>
            </div>
        </section>

        {/* Product Catalog */}
        <section>
          <div className="flex items-center space-x-2 mb-4 px-2">
             <div className="w-1 h-6 bg-orange-500 rounded"></div>
             <h3 className="text-xl font-bold text-slate-800">Best Offers</h3>
          </div>
          <ProductList products={PRODUCTS} />
        </section>

      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-100 py-6 text-center text-slate-500 text-sm">
        <p>© 2024 Mercado Gadgets Calicut. Cash on Delivery available.</p>
      </footer>
    </div>
  );
};

export default App;