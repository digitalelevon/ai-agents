import { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { SYSTEM_INSTRUCTION } from '../constants';
import { createBlob, decode, decodeAudioData } from '../utils/audioUtils';
import { ConnectionState } from '../types';

export const useGeminiLive = () => {
  const [status, setStatus] = useState<ConnectionState>('disconnected');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Refs for audio context and processing
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const aiClientRef = useRef<GoogleGenAI | null>(null);

  const cleanup = useCallback(() => {
    console.log("Cleaning up session resources...");
    
    // Stop all playing audio
    audioSourcesRef.current.forEach(source => {
      try { source.stop(); } catch (e) { /* ignore */ }
    });
    audioSourcesRef.current.clear();

    // Close input stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    // Disconnect audio nodes
    if (scriptProcessorRef.current) {
      scriptProcessorRef.current.disconnect();
      scriptProcessorRef.current = null;
    }
    if (sourceNodeRef.current) {
      sourceNodeRef.current.disconnect();
      sourceNodeRef.current = null;
    }

    // Close audio contexts
    if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
      inputAudioContextRef.current.close();
    }
    inputAudioContextRef.current = null;

    if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
      outputAudioContextRef.current.close();
    }
    outputAudioContextRef.current = null;
    
    // Reset state
    setStatus('disconnected');
    setIsSpeaking(false);
    nextStartTimeRef.current = 0;
    sessionPromiseRef.current = null;
  }, []);

  const connect = useCallback(async () => {
    try {
      // Safe API Key retrieval to prevent 'process is not defined' errors in browser
      let apiKey = "AIzaSyCIEL3XHSYz1IT597xtLH-YvxXKmHaw5WE"; // Default/Fallback
      try {
        if (typeof process !== 'undefined' && process.env && process.env.API_KEY) {
          apiKey = process.env.API_KEY;
        }
      } catch (e) {
        // Ignore process access errors
      }

      if (!apiKey) {
        throw new Error("API Key not found.");
      }

      setStatus('connecting');
      setError(null);

      // Initialize Audio Contexts
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      
      // Force 16kHz for input if possible, which is native to the model
      const inputCtx = new AudioContextClass({ sampleRate: 16000 }); 
      const outputCtx = new AudioContextClass({ sampleRate: 24000 });
      
      // Ensure contexts are running
      if (inputCtx.state === 'suspended') await inputCtx.resume();
      if (outputCtx.state === 'suspended') await outputCtx.resume();

      inputAudioContextRef.current = inputCtx;
      outputAudioContextRef.current = outputCtx;

      const outputNode = outputCtx.createGain();
      outputNode.connect(outputCtx.destination);

      // Get Microphone Stream
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ 
            audio: {
                sampleRate: 16000,
                channelCount: 1,
                echoCancellation: true,
                autoGainControl: true,
                noiseSuppression: true
            } 
        });
        streamRef.current = stream;
      } catch (err) {
        throw new Error("Microphone access denied. Please allow permissions.");
      }

      // Initialize Gemini Client
      const ai = new GoogleGenAI({ apiKey: apiKey });
      aiClientRef.current = ai;

      // Connect to Live API
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } }, // Male voice
          },
          systemInstruction: SYSTEM_INSTRUCTION,
        },
        callbacks: {
          onopen: () => {
            console.log('Gemini Live Session Opened');
            setStatus('connected');
            
            // Start processing audio input
            if (!inputAudioContextRef.current || !streamRef.current) return;
            
            const source = inputAudioContextRef.current.createMediaStreamSource(streamRef.current);
            const scriptProcessor = inputAudioContextRef.current.createScriptProcessor(2048, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              if (!sessionPromiseRef.current) return;

              const inputData = e.inputBuffer.getChannelData(0);
              const currentSampleRate = inputAudioContextRef.current?.sampleRate || 16000;
              const pcmBlob = createBlob(inputData, currentSampleRate);
              
              sessionPromiseRef.current.then((session) => {
                try {
                  session.sendRealtimeInput({ media: pcmBlob });
                } catch (e) {
                  // Session might be closed or sending failed
                }
              }).catch(() => {
                 // Ignore promise rejection
              });
            };

            source.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContextRef.current.destination);
            
            sourceNodeRef.current = source;
            scriptProcessorRef.current = scriptProcessor;
          },
          onmessage: async (message: LiveServerMessage) => {
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            
            if (base64Audio && outputAudioContextRef.current) {
              try {
                const ctx = outputAudioContextRef.current;
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                
                const audioBuffer = await decodeAudioData(
                  decode(base64Audio),
                  ctx,
                  24000,
                  1
                );
                
                const source = ctx.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(outputNode);
                
                source.addEventListener('ended', () => {
                  audioSourcesRef.current.delete(source);
                  if (audioSourcesRef.current.size === 0) {
                    setIsSpeaking(false);
                  }
                });

                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += audioBuffer.duration;
                audioSourcesRef.current.add(source);
                setIsSpeaking(true);
              } catch (err) {
                console.error("Audio decode error:", err);
              }
            }

            const interrupted = message.serverContent?.interrupted;
            if (interrupted) {
              audioSourcesRef.current.forEach((src) => {
                try { src.stop(); } catch(e) {}
              });
              audioSourcesRef.current.clear();
              nextStartTimeRef.current = 0;
              setIsSpeaking(false);
            }
          },
          onclose: (e) => {
            console.log("Session Closed", e);
            setStatus('disconnected');
          },
          onerror: (err: any) => {
            console.error("Session Error:", err);
            let msg = "Connection error.";
            if (err instanceof Error) msg = err.message;
            else if (typeof err === 'object') msg = (err as any).message || JSON.stringify(err);
            
            setError(`Session Error: ${msg}`);
            cleanup();
          }
        }
      });

      sessionPromise.catch(err => {
         console.error("Connection handshake failed:", err);
         setStatus('error');
         setError("Network Error: Could not connect to Gemini. Check your API Key or connection.");
         cleanup();
      });

      sessionPromiseRef.current = sessionPromise;

    } catch (err: any) {
      console.error("Initialization Failed:", err);
      setError(err.message || "Failed to start.");
      setStatus('error');
      cleanup();
    }
  }, [cleanup]);

  const disconnect = useCallback(() => {
    if (sessionPromiseRef.current) {
        sessionPromiseRef.current.then(session => {
            try { session.close(); } catch (e) {}
        }).catch(() => {});
    }
    cleanup();
  }, [cleanup]);

  useEffect(() => {
    return () => { cleanup(); };
  }, [cleanup]);

  return { status, isSpeaking, error, connect, disconnect };
};
