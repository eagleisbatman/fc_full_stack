'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, MicOff, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface VoiceRecorderProps {
  onTranscription: (text: string) => void;
  onClose: () => void;
  isOpen: boolean;
}

export function VoiceRecorder({ onTranscription, onClose, isOpen }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [duration, setDuration] = useState(0);
  const [liveTranscription, setLiveTranscription] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Waveform canvas ref
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const waveformHistory = useRef<number[]>([]);

  // Draw waveform
  const drawWaveform = useCallback(() => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser || !isRecording) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyser.getByteTimeDomainData(dataArray);

    // Calculate RMS for audio level
    let sum = 0;
    for (let i = 0; i < bufferLength; i++) {
      const normalized = (dataArray[i] - 128) / 128;
      sum += normalized * normalized;
    }
    const rms = Math.sqrt(sum / bufferLength);
    setAudioLevel(Math.min(rms * 5, 1)); // Scale for visual effect

    // Clear canvas
    ctx.fillStyle = 'rgb(15, 23, 42)'; // Dark background
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw waveform
    ctx.lineWidth = 2;
    ctx.strokeStyle = isRecording ? 'rgb(34, 197, 94)' : 'rgb(100, 116, 139)';
    ctx.beginPath();

    const sliceWidth = canvas.width / bufferLength;
    let x = 0;

    for (let i = 0; i < bufferLength; i++) {
      const v = dataArray[i] / 128.0;
      const y = (v * canvas.height) / 2;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }

      x += sliceWidth;
    }

    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();

    // Add history point for visual effect
    waveformHistory.current.push(rms);
    if (waveformHistory.current.length > 50) {
      waveformHistory.current.shift();
    }

    // Draw history bars
    const barWidth = canvas.width / 50;
    waveformHistory.current.forEach((level, index) => {
      const height = level * canvas.height * 0.8;
      const alpha = (index / 50) * 0.3;
      ctx.fillStyle = `rgba(34, 197, 94, ${alpha})`;
      ctx.fillRect(
        index * barWidth,
        (canvas.height - height) / 2,
        barWidth - 1,
        height
      );
    });

    animationFrameRef.current = requestAnimationFrame(drawWaveform);
  }, [isRecording]);

  // Start recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      // Set up audio context for visualization
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      analyserRef.current = audioContextRef.current.createAnalyser();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      source.connect(analyserRef.current);
      analyserRef.current.fftSize = 2048;

      recorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await transcribeAudio(audioBlob);
      };

      recorder.start();
      setIsRecording(true);
      setLiveTranscription('Listening...');
      startTimeRef.current = Date.now();

      // Start duration counter
      durationIntervalRef.current = setInterval(() => {
        if (startTimeRef.current) {
          setDuration(Math.floor((Date.now() - startTimeRef.current) / 1000));
        }
      }, 100);

      // Start waveform animation
      drawWaveform();
    } catch (error) {
      console.error('Error starting recording:', error);
      setLiveTranscription('Error: Unable to access microphone');
    }
  };

  // Stop recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);

      // Stop all tracks
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }

      // Clean up audio context
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }

      // Clear animation frame
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }

      // Clear duration interval
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
        durationIntervalRef.current = null;
      }

      waveformHistory.current = [];
      setAudioLevel(0);
    }
  };

  // Transcribe audio
  const transcribeAudio = async (audioBlob: Blob) => {
    setIsTranscribing(true);
    setLiveTranscription('Transcribing your message...');

    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');
      formData.append('model', 'whisper-1');

      const response = await fetch('/api/voice/transcribe', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error('Transcription failed');
      }

      const data = await response.json();
      if (data.text) {
        setLiveTranscription(data.text);
        // Wait a moment to show the transcription before sending
        setTimeout(() => {
          onTranscription(data.text);
          handleClose();
        }, 500);
      }
    } catch (error) {
      console.error('Transcription error:', error);
      setLiveTranscription('Error: Failed to transcribe audio');
    } finally {
      setIsTranscribing(false);
    }
  };

  // Handle close
  const handleClose = () => {
    stopRecording();
    setLiveTranscription('');
    setDuration(0);
    onClose();
  };

  // Format duration
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopRecording();
    };
  }, []);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            Voice Input
          </h3>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleClose}
            className="h-8 w-8 rounded-lg"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Waveform Visualization */}
        <div className="relative bg-slate-900 dark:bg-black rounded-xl p-4">
          <canvas
            ref={canvasRef}
            width={400}
            height={120}
            className="w-full h-30 rounded-lg"
          />

          {/* Audio level indicator */}
          <div className="absolute bottom-2 left-2 right-2">
            <div className="h-1 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 transition-all duration-100"
                style={{ width: `${audioLevel * 100}%` }}
              />
            </div>
          </div>
        </div>

        {/* Recording Status */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center space-x-2">
            {isRecording && (
              <div className="flex items-center space-x-2">
                <div className="h-3 w-3 bg-red-500 rounded-full animate-pulse" />
                <span className="text-sm font-medium text-red-500">Recording</span>
              </div>
            )}
            {isTranscribing && (
              <div className="flex items-center space-x-2">
                <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                <span className="text-sm font-medium text-blue-500">Transcribing</span>
              </div>
            )}
            {(isRecording || isTranscribing) && (
              <span className="text-sm text-slate-500 dark:text-slate-400">
                {formatDuration(duration)}
              </span>
            )}
          </div>
        </div>

        {/* Live Transcription */}
        <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-4 min-h-[80px]">
          <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
            {liveTranscription || 'Click the microphone to start speaking'}
          </p>
        </div>

        {/* Controls */}
        <div className="flex justify-center space-x-3">
          <Button
            size="lg"
            variant={isRecording ? "destructive" : "default"}
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isTranscribing}
            className={cn(
              "h-16 w-16 rounded-full",
              isRecording && "animate-pulse"
            )}
          >
            {isRecording ? (
              <MicOff className="h-6 w-6" />
            ) : (
              <Mic className="h-6 w-6" />
            )}
          </Button>
        </div>

        {/* Instructions */}
        <p className="text-xs text-center text-slate-500 dark:text-slate-400">
          {isRecording
            ? "Click the button again to stop and send your message"
            : "Click the microphone to start recording your message"}
        </p>
      </div>
    </div>
  );
}