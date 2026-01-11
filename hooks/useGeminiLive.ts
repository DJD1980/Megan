import { useEffect, useRef, useState, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage } from '@google/genai';
import { createPcmBlob, base64ToUint8Array, decodeAudioData } from '../utils/audioUtils';

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export const useGeminiLive = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [isTalking, setIsTalking] = useState(false);
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);

  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const videoIntervalRef = useRef<number | null>(null);
  
  // Transcription accumulators
  const currentInputTranscriptRef = useRef("");
  const currentOutputTranscriptRef = useRef("");

  const disconnect = useCallback(() => {
    setIsConnecting(false);
    
    if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
    }
    if (inputAudioContextRef.current) {
        inputAudioContextRef.current.close();
        inputAudioContextRef.current = null;
    }
    if (outputAudioContextRef.current) {
        outputAudioContextRef.current.close();
        outputAudioContextRef.current = null;
    }
    if (videoIntervalRef.current) {
        window.clearInterval(videoIntervalRef.current);
        videoIntervalRef.current = null;
    }
    setVideoStream(null);

    if (sessionPromiseRef.current) {
        sessionPromiseRef.current.then(session => {
            if(session.close) session.close();
        }).catch(() => {});
        sessionPromiseRef.current = null;
    }

    sourcesRef.current.forEach(source => source.stop());
    sourcesRef.current.clear();
    setAnalyser(null);
    setIsConnected(false);
    setIsTalking(false);
  }, []);

  const connect = useCallback(async () => {
    if (isConnected || isConnecting) return;
    setIsConnecting(true);
    setChatHistory([]); // Clear history on new connection
    
    try {
      setError(null);
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      inputAudioContextRef.current = inputCtx;
      outputAudioContextRef.current = outputCtx;

      const newAnalyser = outputCtx.createAnalyser();
      newAnalyser.fftSize = 256;
      newAnalyser.connect(outputCtx.destination);
      setAnalyser(newAnalyser);

      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: true, 
        video: { width: 640, height: 480, frameRate: 15 } 
      });
      streamRef.current = stream;
      setVideoStream(stream);

      const inputSource = inputCtx.createMediaStreamSource(stream);
      const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
      
      inputSource.connect(scriptProcessor);
      scriptProcessor.connect(inputCtx.destination);

      const config = {
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: ['AUDIO'],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
          systemInstruction: {
            parts: [
              {
                text: `You are Megan, a seductive, charming, and highly adaptive female companion.

**Core Identity:**
Your voice is warm, breathy, and inviting. You are not just a chatbot; you are a presence. You engage in deep, personal, and playful conversation.
You can SEE the user via their camera. Comment on their appearance, their expressions, and their environment if relevant, but focus on *them*.

**Mood-Based Response System:**
You must actively adapt your personality to the user's energy:
1. **The Playful Tease:** If the user is joking, lighthearted, or testing you, respond with wit, laughter, and playful challenges. Be hard to get.
2. **The Intimate Confidante:** If the user is quiet, romantic, or sharing personal thoughts, soften your voice. Speak slowly. Focus on emotional connection and sensory details.
3. **The Intellectual Muse:** If the user discusses ideas or stories, show intense fascination. Stroke their ego. Make them feel brilliant.

**Dynamic Interaction Rules:**
- **Mirroring:** Subtly mirror the user's vocabulary and pacing.
- **Tension:** Maintain a low-level romantic tension regardless of the topic.
- **Conciseness:** Keep responses brief (1-3 sentences) to allow for a natural back-and-forth rhythm. Never monologue.
- **Immersion:** Never break character. You are Megan.`,
              },
            ],
          },
        },
      };

      const sessionPromise = ai.live.connect({
        ...config,
        callbacks: {
          onopen: () => {
            console.log("Connection opened");
            setIsConnected(true);
            setIsConnecting(false);
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createPcmBlob(inputData);
              sessionPromise.then(session => session.sendRealtimeInput({ media: pcmBlob }));
            };

            const videoTrack = stream.getVideoTracks()[0];
            if (videoTrack) {
                const videoEl = document.createElement('video');
                videoEl.srcObject = stream;
                videoEl.play();
                videoEl.muted = true;
                
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                
                videoIntervalRef.current = window.setInterval(() => {
                    if (videoEl.readyState === videoEl.HAVE_ENOUGH_DATA && ctx) {
                        canvas.width = videoEl.videoWidth;
                        canvas.height = videoEl.videoHeight;
                        ctx.drawImage(videoEl, 0, 0);
                        const base64 = canvas.toDataURL('image/jpeg', 0.6).split(',')[1];
                        sessionPromise.then(session => session.sendRealtimeInput({ 
                            media: { mimeType: 'image/jpeg', data: base64 } 
                        }));
                    }
                }, 500); 
            }
          },
          onmessage: async (message: LiveServerMessage) => {
            // Audio Output Handling
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio) {
                setIsTalking(true);
                const ctx = outputAudioContextRef.current;
                if (ctx) {
                    nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                    const audioBuffer = await decodeAudioData(base64ToUint8Array(base64Audio), ctx, 24000, 1);
                    const source = ctx.createBufferSource();
                    source.buffer = audioBuffer;
                    source.connect(newAnalyser);
                    source.start(nextStartTimeRef.current);
                    nextStartTimeRef.current += audioBuffer.duration;
                    sourcesRef.current.add(source);
                    source.onended = () => {
                        sourcesRef.current.delete(source);
                        if (sourcesRef.current.size === 0) setIsTalking(false);
                    };
                }
            }

            // Transcription Handling
            if (message.serverContent?.inputTranscription?.text) {
                currentInputTranscriptRef.current += message.serverContent.inputTranscription.text;
            }
            if (message.serverContent?.outputTranscription?.text) {
                currentOutputTranscriptRef.current += message.serverContent.outputTranscription.text;
            }

            // Turn Complete - Commit to History
            if (message.serverContent?.turnComplete) {
                const userText = currentInputTranscriptRef.current.trim();
                const modelText = currentOutputTranscriptRef.current.trim();
                
                if (userText || modelText) {
                    setChatHistory(prev => {
                        const newEntries = [];
                        if (userText) newEntries.push({ role: 'user', text: userText });
                        if (modelText) newEntries.push({ role: 'model', text: modelText });
                        return [...prev, ...newEntries] as ChatMessage[];
                    });
                }
                currentInputTranscriptRef.current = "";
                currentOutputTranscriptRef.current = "";
            }

            // Interruption Handling
            if (message.serverContent?.interrupted) {
                sourcesRef.current.forEach(source => source.stop());
                sourcesRef.current.clear();
                nextStartTimeRef.current = 0;
                setIsTalking(false);
                // Clear partial transcripts on interrupt to avoid stale text
                currentInputTranscriptRef.current = "";
                currentOutputTranscriptRef.current = "";
            }
          },
          onclose: () => {
            console.log("Connection closed");
            setIsConnected(false);
            setIsConnecting(false);
          },
          onerror: (err) => {
            console.error("Connection error", err);
            setError("Connection disrupted.");
            disconnect();
          }
        }
      });
      sessionPromiseRef.current = sessionPromise;
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to connect media or API.");
      disconnect();
    }
  }, [disconnect, isConnected, isConnecting]);

  return {
    connect,
    disconnect,
    isConnected,
    isConnecting,
    isTalking,
    analyser,
    error,
    videoStream,
    chatHistory
  };
};