import React, { useEffect, useRef } from 'react';

interface AvatarProps {
  isTalking: boolean;
  isConnected: boolean;
  analyser: AnalyserNode | null;
}

// Linear Interpolation helper for smooth transitions
const lerp = (start: number, end: number, factor: number) => {
  return start + (end - start) * factor;
};

// Types of subtle "mood" movements
type Expression = {
  rotation: number;
  scale: number;
  y: number; // Vertical shift
  brightness: number;
};

export const Avatar: React.FC<AvatarProps> = ({ isTalking, isConnected, analyser }) => {
  const imageRef = useRef<HTMLImageElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);

  // Animation State
  const currentState = useRef<Expression>({ rotation: 0, scale: 1, y: 0, brightness: 1 });
  const targetState = useRef<Expression>({ rotation: 0, scale: 1, y: 0, brightness: 1 });
  const nextExpressionTime = useRef<number>(0);

  useEffect(() => {
    // Reset if disconnected
    if (!isConnected || !analyser) {
        if (imageRef.current) {
            imageRef.current.style.transform = '';
            imageRef.current.style.filter = '';
        }
        if (glowRef.current) {
            glowRef.current.style.opacity = '0.3';
            glowRef.current.style.transform = 'scale(1)';
        }
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        return;
    }

    const dataArray = new Uint8Array(analyser.fftSize);
    
    const animate = () => {
      // 1. Get Audio Data
      analyser.getByteTimeDomainData(dataArray);
      
      let sum = 0;
      for(let i = 0; i < dataArray.length; i++) {
        const v = (dataArray[i] - 128) / 128;
        sum += v * v;
      }
      const rawVolume = Math.sqrt(sum / dataArray.length);
      const time = performance.now() / 1000;

      // Refined Lip-Sync Mapping
      // 1. Noise Gate: Cut off background hiss
      const effectiveVolume = rawVolume < 0.02 ? 0 : rawVolume;
      
      // 2. Non-linear curve: Accentuates peaks (vowels) and dampens quiet consonants
      // The power of 1.5 pushes low values down and high values up.
      // Multiplier ensures typical speech levels generate visible movement.
      const syncIntensity = Math.min(1, Math.pow(effectiveVolume, 1.5) * 5);

      // 2. Mood Engine: Determine Target "Pose"
      // Every 2-5 seconds, pick a new subtle expression
      if (time > nextExpressionTime.current) {
        const r = Math.random();
        
        if (r < 0.3) {
            // "The Lean" (Intimate/Listening): Slight zoom, neutral tilt
            targetState.current = { rotation: Math.random() * 2 - 1, scale: 1.05, y: 2, brightness: 1.05 };
        } else if (r < 0.6) {
            // "The Perk" (Curiosity/Raised Eyebrow): Head cocked, lifted up
            targetState.current = { rotation: (Math.random() > 0.5 ? 3 : -3), scale: 1.02, y: -3, brightness: 1.1 };
        } else if (r < 0.8) {
             // "The Relax" (Neutral): Reset
            targetState.current = { rotation: 0, scale: 1, y: 0, brightness: 1 };
        } else {
            // "The Amusement" (Playful): Tilted back slightly
            targetState.current = { rotation: Math.random() * 4 - 2, scale: 0.98, y: 1, brightness: 1.02 };
        }
        
        // Schedule next move (random between 2s and 5s)
        nextExpressionTime.current = time + 2 + Math.random() * 3;
      }

      // 3. Smoothly Interpolate Current State towards Target State
      const smoothFactor = 0.02; 
      currentState.current.rotation = lerp(currentState.current.rotation, targetState.current.rotation, smoothFactor);
      currentState.current.scale = lerp(currentState.current.scale, targetState.current.scale, smoothFactor);
      currentState.current.y = lerp(currentState.current.y, targetState.current.y, smoothFactor);
      currentState.current.brightness = lerp(currentState.current.brightness, targetState.current.brightness, smoothFactor);


      if (imageRef.current) {
        // --- BASE IDLE (Breathing) ---
        const breatheScale = 1 + 0.015 * Math.sin(time * 1.2);
        
        // --- SPEECH REACTION (Lip Sync Simulation) ---
        // Instead of uniform scaling, we use differential scaling to mimic jaw movement.
        // Jaw drops (Scale Y increases), Width narrows slightly (Scale X decreases).
        const jawOpen = isTalking ? syncIntensity * 0.12 : 0; // Max 12% vertical stretch
        const cheekNarrow = isTalking ? syncIntensity * 0.04 : 0; // Max 4% horizontal squeeze
        
        // Energy Transfer: Talking creates energetic head bobs
        const speechTilt = isTalking ? Math.sin(time * 10) * (syncIntensity * 3) : 0;
        const speechY = isTalking ? Math.sin(time * 20) * (syncIntensity * 1.5) : 0;

        // --- COMPOSITION ---
        const totalRotation = currentState.current.rotation + speechTilt;
        
        // Combine breathing + mood zoom + jaw drop
        const totalScaleY = (currentState.current.scale * breatheScale) + jawOpen;
        const totalScaleX = (currentState.current.scale * breatheScale) - cheekNarrow;
        
        const totalY = currentState.current.y + speechY;

        imageRef.current.style.transform = `
            translateY(${totalY}px) 
            scale(${totalScaleX}, ${totalScaleY}) 
            rotate(${totalRotation}deg)
        `;
        
        // Lighting: Reacts to volume
        const baseBright = currentState.current.brightness;
        const speechBright = 1 + syncIntensity * 0.2;
        const totalBright = Math.min(1.4, baseBright * speechBright);
        const totalSat = 1 + syncIntensity * 0.15;

        imageRef.current.style.filter = `brightness(${totalBright}) saturate(${totalSat})`;
      }
      
      if (glowRef.current) {
         const baseGlow = 0.3 + 0.1 * Math.sin(time * 2);
         const voiceGlow = syncIntensity * 1.2;
         glowRef.current.style.opacity = `${Math.min(0.8, baseGlow + voiceGlow)}`;
         glowRef.current.style.transform = `scale(${1 + syncIntensity * 0.4})`;
      }

      rafRef.current = requestAnimationFrame(animate);
    };
    
    animate();

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [analyser, isConnected, isTalking]); 

  return (
    <div className="relative w-64 h-64 md:w-80 md:h-80 flex items-center justify-center group">
      {/* Outer Glow Ring */}
      <div 
        ref={glowRef}
        className="absolute inset-0 rounded-full bg-rose-600/40 blur-3xl transition-transform duration-75 will-change-transform"
        style={{ opacity: 0.2, transform: 'scale(1)' }}
      />
      
      {/* Inner Decoration Ring */}
      <div 
        className={`absolute inset-3 rounded-full border border-rose-500/30 transition-all duration-1000 ${
            isConnected ? 'opacity-100' : 'opacity-20'
        }`} 
      />

      {/* Main Avatar Image Container */}
      <div className={`relative w-full h-full rounded-full overflow-hidden border-4 border-rose-950/80 shadow-2xl z-10 bg-black`}>
        <img 
          ref={imageRef}
          src="./avatar.jpg" 
          alt="Megan Avatar" 
          className={`w-full h-full object-cover will-change-transform ${!isConnected ? 'grayscale opacity-50' : ''}`}
          onError={(e) => {
            (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=1000&auto=format&fit=crop"; 
          }}
        />
        
        {/* Shine/Reflection overlay */}
        <div className="absolute inset-0 bg-gradient-to-tr from-rose-900/10 to-transparent pointer-events-none mix-blend-overlay"></div>
      </div>
    </div>
  );
};