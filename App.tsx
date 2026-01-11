import React, { useState } from 'react';
import { useGeminiLive } from './hooks/useGeminiLive';
import { Visualizer } from './components/Visualizer';
import { Avatar } from './components/Avatar';
import { UserVideo } from './components/UserVideo';
import { ChatLog } from './components/ChatLog';

const App: React.FC = () => {
  const { connect, disconnect, isConnected, isConnecting, isTalking, analyser, error, videoStream, chatHistory } = useGeminiLive();
  const [isChatOpen, setIsChatOpen] = useState(false);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-black via-slate-900 to-rose-950 text-rose-50 overflow-hidden relative">
      
      {/* Chat Log Sidebar */}
      <ChatLog 
        messages={chatHistory} 
        isOpen={isChatOpen} 
        onClose={() => setIsChatOpen(false)} 
      />

      {/* Header Buttons Area */}
      <div className="absolute top-6 left-6 z-50">
        <button
            onClick={() => setIsChatOpen(!isChatOpen)}
            className="group flex items-center gap-2 text-[10px] font-mono tracking-widest uppercase text-rose-300/60 hover:text-rose-200 transition-colors"
        >
            <div className="w-8 h-8 rounded-full border border-rose-500/30 flex items-center justify-center bg-black/20 group-hover:bg-rose-900/20 transition-all">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
                </svg>
            </div>
            <span className="hidden md:inline group-hover:opacity-100 opacity-60 transition-opacity">LOGS</span>
        </button>
      </div>

      {/* Connection Indicator */}
      <div className="absolute top-6 right-6 z-50 flex items-center gap-3">
        <span className={`text-[10px] font-mono tracking-widest uppercase transition-colors duration-300 ${isConnected ? 'text-emerald-400/80' : isConnecting ? 'text-amber-400/80' : 'text-rose-900/60'}`}>
            {isConnected ? 'LINK ACTIVE' : isConnecting ? 'CONNECTING' : 'OFFLINE'}
        </span>
        <div className={`w-2 h-2 rounded-full transition-all duration-500 ${
            isConnected ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : 
            isConnecting ? 'bg-amber-500 animate-pulse shadow-[0_0_10px_#f59e0b]' : 
            'bg-rose-900/40'
        }`} />
      </div>

      {/* Background Ambience */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
        <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-rose-900/10 rounded-full blur-[100px] animate-pulse"></div>
        <div className="absolute top-[60%] right-[10%] w-[40%] h-[40%] bg-purple-900/10 rounded-full blur-[100px]"></div>
      </div>

      <div className="relative z-10 w-full max-w-2xl flex flex-col items-center gap-6">
        
        {/* Header */}
        <div className="text-center space-y-1 z-20">
          <h1 className="text-4xl md:text-5xl font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-rose-200 to-rose-500 drop-shadow-[0_0_10px_rgba(225,29,72,0.5)]">
            MEGAN
          </h1>
          <p className="text-rose-200/60 text-xs md:text-sm tracking-[0.2em] uppercase font-light">
            Interactive Video Companion
          </p>
        </div>

        {/* Main Interface */}
        <div className="relative w-full flex flex-col items-center">
            
            {/* Avatar Section */}
            <div className="mb-6 relative z-10">
                <Avatar 
                  isTalking={isTalking} 
                  isConnected={isConnected} 
                  analyser={analyser}
                />
            </div>

            {/* Visualizer (Below Avatar) */}
            <div className="w-full max-w-sm h-16 opacity-50 mb-6">
                <Visualizer analyser={analyser} isActive={isConnected} />
            </div>
            
            {/* Status Text */}
            <div className="h-6 flex items-center justify-center mb-6">
                {error ? (
                    <span className="text-red-400 text-xs bg-red-900/20 px-4 py-1 rounded-full border border-red-900/50">
                    {error}
                    </span>
                ) : (
                    <p className={`text-rose-400/60 text-xs tracking-widest transition-opacity duration-500 ${isConnected ? 'opacity-100' : 'opacity-0'}`}>
                        {isTalking ? 'MEGAN IS SPEAKING...' : 'LISTENING & WATCHING...'}
                    </p>
                )}
            </div>

            {/* Controls */}
            <div className="flex flex-col gap-4 w-full max-w-xs px-8 z-20">
            {!isConnected ? (
                <button
                onClick={connect}
                disabled={isConnecting}
                className={`w-full py-4 rounded-full bg-gradient-to-r from-rose-700 to-rose-900 text-white font-serif tracking-widest text-lg shadow-[0_0_20px_rgba(225,29,72,0.3)] border border-rose-500/20 transition-all duration-300 ${
                    isConnecting ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-[0_0_30px_rgba(225,29,72,0.5)] hover:scale-[1.02] active:scale-95 glow-pulse'
                }`}
                >
                {isConnecting ? 'INITIALIZING...' : 'AWAKEN MEGAN'}
                </button>
            ) : (
                <button
                onClick={disconnect}
                className="w-full py-3 rounded-full bg-transparent border border-rose-900/50 text-rose-300 font-serif tracking-widest text-xs hover:bg-rose-950/30 hover:border-rose-500/50 transition-all duration-300"
                >
                END SESSION
                </button>
            )}
            </div>
        </div>

        {/* User Camera Preview */}
        <UserVideo stream={videoStream} />

        {/* Footer */}
        <div className="absolute -bottom-12 text-rose-900/30 text-[10px] text-center">
          <p>Powered by Gemini 2.5 Live API</p>
        </div>

      </div>
    </div>
  );
};

export default App;