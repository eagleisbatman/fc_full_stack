'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { X, Check } from 'lucide-react';

interface VoiceWaveformProps {
  analyser: AnalyserNode | null;
  isRecording: boolean;
  isTranscribing: boolean;
  onStop: () => void;
  transcript?: string;
}

export function VoiceWaveform({
  analyser,
  isRecording,
  isTranscribing,
  onStop,
  transcript,
}: VoiceWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();

  useEffect(() => {
    if (!analyser || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animationRef.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      ctx.fillStyle = 'rgba(0, 0, 0, 0)';
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width / bufferLength) * 2.5;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * canvas.height * 0.8;

        // Use gradient colors for the bars
        const gradient = ctx.createLinearGradient(0, canvas.height - barHeight, 0, canvas.height);
        gradient.addColorStop(0, '#10b981');
        gradient.addColorStop(1, '#059669');

        ctx.fillStyle = gradient;
        ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);

        x += barWidth + 1;
      }
    };

    draw();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [analyser]);

  return (
    <div className="relative min-h-[70px] w-full bg-background/80 backdrop-blur-sm border-2 border-green-500 rounded-2xl p-4 flex items-center justify-between">
      <div className="flex-1 flex items-center gap-4">
        {isTranscribing ? (
          <div className="flex-1 flex items-center gap-3">
            <div className="animate-spin h-5 w-5 border-2 border-green-500 border-t-transparent rounded-full"></div>
            <span className="text-sm text-muted-foreground">Transcribing...</span>
          </div>
        ) : isRecording ? (
          <>
            <canvas
              ref={canvasRef}
              width={600}
              height={60}
              className="flex-1"
              style={{ maxWidth: '600px' }}
            />
            <span className="text-sm text-muted-foreground animate-pulse">Listening...</span>
          </>
        ) : transcript ? (
          <span className="text-base font-medium">{transcript}</span>
        ) : null}
      </div>
      <div className="flex gap-2">
        <Button
          size="icon"
          variant="ghost"
          onClick={onStop}
          className="h-10 w-10 rounded-full hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950 dark:hover:text-red-400"
        >
          <X className="h-5 w-5" />
        </Button>
        {isRecording && (
          <Button
            size="icon"
            variant="default"
            onClick={onStop}
            className="h-10 w-10 rounded-full bg-green-600 hover:bg-green-700"
          >
            <Check className="h-5 w-5" />
          </Button>
        )}
      </div>
    </div>
  );
}