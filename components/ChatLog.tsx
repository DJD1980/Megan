import React, { useEffect, useRef } from 'react';
import { ChatMessage } from '../hooks/useGeminiLive';

interface ChatLogProps {
  messages: ChatMessage[];
  isOpen: boolean;
  onClose: () => void;
}

export const ChatLog: React.FC<ChatLogProps> = ({ messages, isOpen, onClose }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  return (
    <div 
      className={`fixed inset-y-0 left-0 w-full sm:w-96 bg-black/95 border-r border-rose-900/30 shadow-[0_0_50px_rgba(0,0,0,0.8)] z-[100] transform transition-transform duration-500 ease-in-out ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-rose-900/20 bg-gradient-to-r from-rose-950/20 to-transparent">
        <h2 className="text-rose-200 font-serif tracking-[0.2em] text-sm">MEMORY LOG</h2>
        <button 
          onClick={onClose}
          className="text-rose-500 hover:text-rose-300 transition-colors p-2"
          aria-label="Close Chat Log"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="h-[calc(100vh-80px)] overflow-y-auto p-6 space-y-6 custom-scrollbar">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-rose-900/40 text-xs tracking-widest text-center space-y-2">
            <span className="text-2xl opacity-50">✦</span>
            <p>NO MEMORIES YET</p>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} space-y-1 animate-fade-in`}>
              <span className={`text-[10px] uppercase tracking-wider ${msg.role === 'user' ? 'text-emerald-500/50' : 'text-rose-500/50'}`}>
                {msg.role === 'user' ? 'YOU' : 'MEGAN'}
              </span>
              <div 
                className={`max-w-[85%] p-3 rounded-lg text-sm leading-relaxed font-light ${
                  msg.role === 'user' 
                    ? 'bg-rose-900/10 border border-emerald-900/30 text-emerald-100/80 rounded-tr-none' 
                    : 'bg-rose-950/20 border border-rose-900/30 text-rose-100/90 rounded-tl-none shadow-[0_0_15px_rgba(225,29,72,0.1)]'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0, 0, 0, 0.2);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(225, 29, 72, 0.2);
          border-radius: 2px;
        }
        @keyframes fade-in {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
            animation: fade-in 0.5s ease-out forwards;
        }
      `}</style>
    </div>
  );
};