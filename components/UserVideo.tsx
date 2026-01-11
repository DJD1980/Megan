import React, { useEffect, useRef } from 'react';

interface UserVideoProps {
  stream: MediaStream | null;
}

export const UserVideo: React.FC<UserVideoProps> = ({ stream }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  if (!stream) return null;

  return (
    <div className="absolute bottom-4 right-4 w-32 h-48 bg-black rounded-lg overflow-hidden border border-rose-900/50 shadow-lg z-20">
      <video 
        ref={videoRef} 
        autoPlay 
        muted 
        playsInline 
        className="w-full h-full object-cover transform scale-x-[-1]" 
      />
      <div className="absolute top-1 left-2 text-[10px] text-rose-500/80 font-bold tracking-widest uppercase">
        YOU
      </div>
    </div>
  );
};