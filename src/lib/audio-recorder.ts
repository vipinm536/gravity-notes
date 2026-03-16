// Audio recording service for voice notes with real-time waveform
export interface AudioRecorderState {
  isRecording: boolean;
  isPaused: boolean;
  duration: number;
  audioBlob: Blob | null;
  waveformData: number[];
}

export type AudioRecorderCallback = (state: AudioRecorderState) => void;

export class AudioRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private audioChunks: Blob[] = [];
  private startTime: number = 0;
  private durationInterval: ReturnType<typeof setInterval> | null = null;
  private animationFrame: number | null = null;
  private callback: AudioRecorderCallback | null = null;
  private currentState: AudioRecorderState = {
    isRecording: false,
    isPaused: false,
    duration: 0,
    audioBlob: null,
    waveformData: [],
  };

  async start(callback: AudioRecorderCallback): Promise<void> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Set up audio analysis for waveform visualization
      this.audioContext = new AudioContext();
      const source = this.audioContext.createMediaStreamSource(stream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      source.connect(this.analyser);
      
      this.mediaRecorder = new MediaRecorder(stream);
      this.audioChunks = [];
      this.callback = callback;

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = () => {
        const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
        this.currentState = {
          ...this.currentState,
          isRecording: false,
          isPaused: false,
          audioBlob,
        };
        this.notifyCallback();
        
        // Clean up
        if (this.animationFrame) {
          cancelAnimationFrame(this.animationFrame);
          this.animationFrame = null;
        }
        stream.getTracks().forEach(track => track.stop());
        if (this.audioContext) {
          this.audioContext.close();
          this.audioContext = null;
        }
      };

      this.mediaRecorder.start();
      this.startTime = Date.now();
      this.currentState = {
        isRecording: true,
        isPaused: false,
        duration: 0,
        audioBlob: null,
        waveformData: new Array(30).fill(2),
      };
      this.notifyCallback();

      // Start duration timer
      this.durationInterval = setInterval(() => {
        if (!this.currentState.isPaused) {
          this.currentState.duration = Date.now() - this.startTime;
          this.notifyCallback();
        }
      }, 100);

      // Start waveform visualization
      this.drawWaveform();
    } catch (error) {
      console.error('Failed to start recording:', error);
      throw error;
    }
  }

  private drawWaveform(): void {
    if (!this.analyser || !this.currentState.isRecording) return;

    const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(dataArray);

    // Sample 30 points for visualization
    const step = Math.floor(dataArray.length / 30);
    const waveformData: number[] = [];
    
    for (let i = 0; i < 30; i++) {
      const value = dataArray[i * step];
      // Normalize to 1-10 range for height percentage
      const normalized = Math.max(1, Math.min(10, (value / 255) * 10 + 1));
      waveformData.push(normalized);
    }

    this.currentState.waveformData = waveformData;
    this.notifyCallback();

    this.animationFrame = requestAnimationFrame(() => this.drawWaveform());
  }

  pause(): void {
    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.mediaRecorder.pause();
      this.currentState.isPaused = true;
      this.notifyCallback();
    }
  }

  resume(): void {
    if (this.mediaRecorder && this.mediaRecorder.state === 'paused') {
      this.mediaRecorder.resume();
      this.currentState.isPaused = false;
      this.notifyCallback();
    }
  }

  stop(): Promise<Blob | null> {
    return new Promise((resolve) => {
      if (this.durationInterval) {
        clearInterval(this.durationInterval);
        this.durationInterval = null;
      }
      
      if (this.animationFrame) {
        cancelAnimationFrame(this.animationFrame);
        this.animationFrame = null;
      }
      
      if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
        const originalOnStop = this.mediaRecorder.onstop;
        this.mediaRecorder.onstop = () => {
          const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
          this.currentState = {
            isRecording: false,
            isPaused: false,
            duration: 0,
            audioBlob,
            waveformData: [],
          };
          this.notifyCallback();
          resolve(audioBlob);
          
          if (originalOnStop) {
            originalOnStop.call(this.mediaRecorder, new Event('stop'));
          }
        };
        this.mediaRecorder.stop();
      } else {
        resolve(null);
      }
    });
  }

  cancel(): void {
    if (this.durationInterval) {
      clearInterval(this.durationInterval);
      this.durationInterval = null;
    }
    
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }
    
    if (this.mediaRecorder) {
      this.audioChunks = [];
      this.mediaRecorder.stop();
    }
    
    this.currentState = {
      isRecording: false,
      isPaused: false,
      duration: 0,
      audioBlob: null,
      waveformData: [],
    };
    this.notifyCallback();
  }

  private notifyCallback(): void {
    if (this.callback) {
      this.callback({ ...this.currentState });
    }
  }

  getState(): AudioRecorderState {
    return { ...this.currentState };
  }
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
