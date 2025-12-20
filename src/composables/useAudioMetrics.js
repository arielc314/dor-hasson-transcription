/**
 * Composable for Audio Metrics
 * מדידת מדדים קוליים בזמן אמת - ווליום וקצב דיבור
 */

import { ref, computed, onUnmounted } from 'vue';

export function useAudioMetrics() {
  const currentVolume = ref(0); // 0-100
  const averageVolume = ref(0);
  const speechPace = ref(0); // words per minute
  const isAnalyzing = ref(false);
  
  let audioContext = null;
  let analyser = null;
  let microphone = null;
  let dataArray = null;
  let animationFrameId = null;
  let volumeHistory = [];
  let wordCountHistory = [];
  let timeHistory = [];
  const MAX_HISTORY = 60; // Keep last 60 seconds of data

  // Computed properties
  const volumeLevel = computed(() => {
    const vol = currentVolume.value;
    if (vol < 20) return { level: 'נמוך', color: 'var(--color-error)', icon: '🔇' };
    if (vol < 40) return { level: 'נמוך-בינוני', color: 'var(--color-warning)', icon: '🔉' };
    if (vol < 70) return { level: 'בינוני', color: 'var(--color-info)', icon: '🔊' };
    return { level: 'גבוה', color: 'var(--color-success)', icon: '🔊' };
  });

  const paceLevel = computed(() => {
    const pace = speechPace.value;
    if (pace === 0) return { level: 'אין דיבור', color: 'var(--color-gray-500)', icon: '⏸️' };
    if (pace < 60) return { level: 'איטי', color: 'var(--color-warning)', icon: '🐢' };
    if (pace < 120) return { level: 'נורמלי', color: 'var(--color-success)', icon: '✅' };
    if (pace < 180) return { level: 'מהיר', color: 'var(--color-info)', icon: '⚡' };
    return { level: 'מאוד מהיר', color: 'var(--color-error)', icon: '🚀' };
  });

  // Initialize audio analysis
  const initializeAudioAnalysis = async () => {
    try {
      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });

      // Create audio context
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      analyser = audioContext.createAnalyser();
      microphone = audioContext.createMediaStreamSource(stream);
      
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      microphone.connect(analyser);
      
      const bufferLength = analyser.frequencyBinCount;
      dataArray = new Uint8Array(bufferLength);
      
      isAnalyzing.value = true;
      startVolumeAnalysis();
      
      return true;
    } catch (error) {
      console.error('Error initializing audio analysis:', error);
      isAnalyzing.value = false;
      return false;
    }
  };

  // Start continuous volume analysis
  const startVolumeAnalysis = () => {
    if (!analyser || !dataArray) return;

    const analyze = () => {
      if (!isAnalyzing.value) return;

      analyser.getByteFrequencyData(dataArray);
      
      // Calculate average volume
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
      }
      const avg = sum / dataArray.length;
      
      // Convert to 0-100 scale
      const volume = Math.min(100, (avg / 255) * 100);
      currentVolume.value = Math.round(volume);
      
      // Update history
      const now = Date.now();
      volumeHistory.push({ volume, timestamp: now });
      
      // Keep only recent history
      if (volumeHistory.length > MAX_HISTORY) {
        volumeHistory.shift();
      }
      
      // Calculate average volume over last 5 seconds
      const recentVolumes = volumeHistory.filter(
        v => now - v.timestamp < 5000
      );
      if (recentVolumes.length > 0) {
        averageVolume.value = Math.round(
          recentVolumes.reduce((sum, v) => sum + v.volume, 0) / recentVolumes.length
        );
      }

      animationFrameId = requestAnimationFrame(analyze);
    };

    analyze();
  };

  // Update speech pace based on word count and time
  const updateSpeechPace = (wordCount, elapsedSeconds) => {
    if (elapsedSeconds <= 0) {
      speechPace.value = 0;
      return;
    }

    const now = Date.now();
    wordCountHistory.push({ words: wordCount, timestamp: now });
    timeHistory.push({ seconds: elapsedSeconds, timestamp: now });

    // Keep only recent history
    if (wordCountHistory.length > MAX_HISTORY) {
      wordCountHistory.shift();
    }
    if (timeHistory.length > MAX_HISTORY) {
      timeHistory.shift();
    }

    // Calculate pace over last 10 seconds
    const recentWords = wordCountHistory.filter(
      w => now - w.timestamp < 10000
    );
    const recentTimes = timeHistory.filter(
      t => now - t.timestamp < 10000
    );

    if (recentWords.length > 1 && recentTimes.length > 1) {
      const firstWords = recentWords[0].words;
      const lastWords = recentWords[recentWords.length - 1].words;
      const firstTime = recentTimes[0].seconds;
      const lastTime = recentTimes[recentTimes.length - 1].seconds;
      
      const wordDiff = lastWords - firstWords;
      const timeDiff = lastTime - firstTime;
      
      if (timeDiff > 0) {
        const wordsPerSecond = wordDiff / timeDiff;
        speechPace.value = Math.round(wordsPerSecond * 60); // Convert to WPM
      }
    } else if (elapsedSeconds > 0) {
      // Fallback: calculate from total
      speechPace.value = Math.round((wordCount / elapsedSeconds) * 60);
    }
  };

  // Stop audio analysis
  const stopAudioAnalysis = () => {
    isAnalyzing.value = false;
    
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
    
    if (microphone) {
      microphone.disconnect();
      microphone = null;
    }
    
    if (audioContext && audioContext.state !== 'closed') {
      audioContext.close();
      audioContext = null;
    }
    
    analyser = null;
    dataArray = null;
    currentVolume.value = 0;
    averageVolume.value = 0;
    volumeHistory = [];
    wordCountHistory = [];
    timeHistory = [];
  };

  // Reset metrics
  const resetMetrics = () => {
    currentVolume.value = 0;
    averageVolume.value = 0;
    speechPace.value = 0;
    volumeHistory = [];
    wordCountHistory = [];
    timeHistory = [];
  };

  // Cleanup on unmount
  onUnmounted(() => {
    stopAudioAnalysis();
  });

  return {
    // State
    currentVolume,
    averageVolume,
    speechPace,
    isAnalyzing,
    
    // Computed
    volumeLevel,
    paceLevel,
    
    // Methods
    initializeAudioAnalysis,
    stopAudioAnalysis,
    updateSpeechPace,
    resetMetrics,
  };
}

