import React from 'react';
import { Volume2, Volume1, VolumeX } from 'lucide-react';

interface VolumeControlProps {
  volume: number;
  setVolume: (volume: number) => void;
  isMuted: boolean;
  toggleMute: () => void;
  isConnected?: boolean;
}

export const VolumeControl: React.FC<VolumeControlProps> = ({
  volume,
  setVolume,
  isMuted,
  toggleMute,
  isConnected = false,
}) => {
  const currentPercentage = isMuted ? 0 : Math.round(volume * 100);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
  };

  const getVolumeIcon = () => {
    if (isMuted || volume === 0) {
      return <VolumeX className="w-4 h-4 text-rose-400/70 group-hover:text-rose-300" />;
    }
    if (volume < 0.5) {
      return <Volume1 className="w-4 h-4 text-rose-400 group-hover:text-rose-200" />;
    }
    return <Volume2 className="w-4 h-4 text-rose-400 group-hover:text-rose-200" />;
  };

  return (
    <div
      id="voice-volume-control-panel"
      className="w-full bg-black/40 backdrop-blur-md border border-rose-900/40 rounded-2xl px-4 py-3 shadow-[0_4px_20px_rgba(0,0,0,0.4)] transition-all duration-300 hover:border-rose-700/50"
    >
      <div className="flex items-center justify-between gap-3">
        {/* Mute / Unmute Toggle Button */}
        <button
          id="volume-mute-toggle-btn"
          type="button"
          onClick={toggleMute}
          className="group flex items-center justify-center w-8 h-8 rounded-full bg-rose-950/40 hover:bg-rose-900/40 border border-rose-800/30 transition-all duration-200 active:scale-95 focus:outline-none focus:ring-1 focus:ring-rose-500/50"
          aria-label={isMuted ? 'Unmute companion voice' : 'Mute companion voice'}
          title={isMuted ? 'Unmute' : 'Mute'}
        >
          {getVolumeIcon()}
        </button>

        {/* Interactive Volume Slider */}
        <div className="flex-1 flex flex-col gap-1">
          <div className="flex items-center justify-between text-[11px] font-mono tracking-wider">
            <span className="text-rose-300/70 uppercase">Voice Level</span>
            <span
              id="volume-percentage-display"
              className={`font-semibold transition-colors duration-200 ${
                isMuted ? 'text-rose-500/60 line-through' : 'text-rose-200'
              }`}
            >
              {isMuted ? 'MUTED' : `${currentPercentage}%`}
            </span>
          </div>

          <div className="relative flex items-center h-4">
            <input
              id="voice-volume-range-slider"
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={isMuted ? 0 : volume}
              onChange={handleSliderChange}
              aria-label="Voice conversation volume slider"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={currentPercentage}
              className="w-full h-1.5 bg-rose-950/80 rounded-lg appearance-none cursor-pointer accent-rose-500 focus:outline-none transition-all"
              style={{
                background: `linear-gradient(to right, #f43f5e 0%, #be123c ${currentPercentage}%, #270810 ${currentPercentage}%, #270810 100%)`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Quick Volume Preset Steps */}
      <div className="mt-2 pt-2 border-t border-rose-900/20 flex items-center justify-between px-1">
        <span className="text-[9px] font-mono text-rose-400/40 uppercase tracking-widest">Presets</span>
        <div className="flex items-center gap-1.5">
          {[
            { label: '25%', val: 0.25 },
            { label: '50%', val: 0.5 },
            { label: '75%', val: 0.75 },
            { label: '100%', val: 1.0 },
          ].map((preset) => (
            <button
              key={preset.label}
              id={`volume-preset-btn-${preset.label.replace('%', '')}`}
              type="button"
              onClick={() => setVolume(preset.val)}
              className={`px-1.5 py-0.5 text-[9px] font-mono rounded transition-all duration-150 ${
                !isMuted && Math.abs(volume - preset.val) < 0.05
                  ? 'bg-rose-600/30 text-rose-200 border border-rose-500/40 font-bold'
                  : 'text-rose-400/50 hover:text-rose-200 hover:bg-rose-950/40'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
