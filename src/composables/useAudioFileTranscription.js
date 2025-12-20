/**
 * Composable for Audio File Transcription
 * תמלול קבצי שמע - פתרון מקצועי לעברית
 */

import { ref, computed } from 'vue';

export function useAudioFileTranscription() {
  const isProcessing = ref(false);
  const processingProgress = ref(0);
  const selectedFile = ref(null);
  const transcriptionResult = ref('');
  const error = ref(null);
  const isSupported = ref(false);
  
  let recognition = null;
  let audioContext = null;
  let audioElement = null;
  let mediaStreamDestination = null;
  let mediaStreamSource = null;
  let mediaStream = null;

  // Computed properties
  const fileName = computed(() => {
    return selectedFile.value?.name || '';
  });

  const fileSize = computed(() => {
    if (!selectedFile.value) return 0;
    const sizeMB = selectedFile.value.size / (1024 * 1024);
    return sizeMB.toFixed(2);
  });

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Check if file transcription is supported
  const checkSupport = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    
    isSupported.value = !!(SpeechRecognition && AudioContext);
    return isSupported.value;
  };

  // Initialize recognition for file transcription
  const initializeRecognition = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      error.value = 'הדפדפן שלך לא תומך בתמלול קולי';
      return false;
    }

    recognition = new SpeechRecognition();
    recognition.lang = 'he-IL';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
        } else {
          interimTranscript += transcript;
        }
      }

      transcriptionResult.value = finalTranscript + interimTranscript;
      
      // Update progress based on audio playback
      if (audioElement && audioElement.duration) {
        processingProgress.value = Math.round(
          (audioElement.currentTime / audioElement.duration) * 100
        );
      }
    };

    recognition.onerror = (event) => {
      console.error('Recognition error:', event.error);
      if (event.error !== 'no-speech') {
        error.value = `שגיאה בתמלול: ${event.error}`;
        stopProcessing();
      }
    };

    recognition.onend = () => {
      // If still processing and audio is still playing, restart recognition
      if (isProcessing.value && audioElement && !audioElement.paused) {
        try {
          recognition.start();
        } catch (e) {
          console.error('Error restarting recognition:', e);
        }
      } else if (isProcessing.value && audioElement && audioElement.paused) {
        // Audio finished
        stopProcessing();
      }
    };

    return true;
  };

  // Create MediaStream from audio file
  const createMediaStreamFromFile = async (file) => {
    try {
      const fileURL = URL.createObjectURL(file);
      audioElement = new Audio(fileURL);
      
      // Wait for audio to be ready
      await new Promise((resolve, reject) => {
        audioElement.onloadedmetadata = () => {
          audioElement.play().then(() => {
            audioElement.pause();
            audioElement.currentTime = 0;
            resolve();
          }).catch(reject);
        };
        audioElement.onerror = reject;
      });

      // Create audio context
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      
      // Create source from audio element
      const source = audioContext.createMediaElementSource(audioElement);
      mediaStreamDestination = audioContext.createMediaStreamDestination();
      
      // Connect source to destination
      source.connect(mediaStreamDestination);
      
      // Get the media stream
      mediaStream = mediaStreamDestination.stream;
      
      return true;
    } catch (err) {
      console.error('Error creating media stream:', err);
      error.value = 'שגיאה בטעינת קובץ השמע';
      return false;
    }
  };

  // Start transcription from file
  const transcribeFile = async (file, transcriptionType = 'standard') => {
    if (!file) {
      error.value = 'אנא בחר קובץ שמע';
      return false;
    }

    // Check if file is audio
    if (!file.type.startsWith('audio/') && !file.name.match(/\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i)) {
      error.value = 'הקובץ שנבחר אינו קובץ שמע תקני';
      return false;
    }

    selectedFile.value = file;
    transcriptionResult.value = '';
    error.value = null;
    isProcessing.value = true;
    processingProgress.value = 0;

    // Check support
    if (!checkSupport()) {
      error.value = 'הדפדפן שלך לא תומך בתמלול קבצים';
      isProcessing.value = false;
      return false;
    }

    // Initialize recognition
    if (!initializeRecognition()) {
      isProcessing.value = false;
      return false;
    }

    try {
      // Create media stream from file
      const streamCreated = await createMediaStreamFromFile(file);
      if (!streamCreated) {
        isProcessing.value = false;
        return false;
      }

      // Configure recognition based on transcription type
      if (transcriptionType === 'enhanced') {
        recognition.maxAlternatives = 3;
      } else if (transcriptionType === 'professional') {
        recognition.maxAlternatives = 5;
      }

      // Start recognition before playing audio
      recognition.start();

      // Play audio
      audioElement.onended = () => {
        stopProcessing();
      };

      audioElement.onerror = () => {
        error.value = 'שגיאה בהשמעת קובץ השמע';
        stopProcessing();
      };

      // Update progress while playing
      const progressInterval = setInterval(() => {
        if (audioElement && audioElement.duration) {
          processingProgress.value = Math.round(
            (audioElement.currentTime / audioElement.duration) * 100
          );
        }
      }, 100);

      // Store interval for cleanup
      audioElement._progressInterval = progressInterval;

      // Start playback
      await audioElement.play();

      return true;
    } catch (err) {
      console.error('Error transcribing file:', err);
      error.value = 'שגיאה בתמלול הקובץ';
      stopProcessing();
      return false;
    }
  };

  // Stop processing
  const stopProcessing = () => {
    isProcessing.value = false;
    
    if (recognition) {
      try {
        recognition.stop();
      } catch (e) {
        console.error('Error stopping recognition:', e);
      }
    }

    if (audioElement) {
      audioElement.pause();
      audioElement.currentTime = 0;
      
      if (audioElement._progressInterval) {
        clearInterval(audioElement._progressInterval);
      }
      
      if (audioElement.src) {
        URL.revokeObjectURL(audioElement.src);
      }
    }

    if (audioContext && audioContext.state !== 'closed') {
      audioContext.close();
    }

    processingProgress.value = 100;
  };

  // Clear all data
  const clear = () => {
    stopProcessing();
    selectedFile.value = null;
    transcriptionResult.value = '';
    error.value = null;
    processingProgress.value = 0;
  };

  // Get transcription statistics
  const getStats = computed(() => {
    const text = transcriptionResult.value.trim();
    const words = text ? text.split(/\s+/).filter((w) => w.length > 0) : [];
    
    return {
      wordCount: words.length,
      characterCount: text.length,
      characterCountNoSpaces: text.replace(/\s+/g, '').length,
    };
  });

  // Apply post-processing based on transcription type
  const applyPostProcessing = (text, type) => {
    if (!text) return text;
    
    let processed = text;

    switch (type) {
      case 'professional':
        // Add punctuation and formatting
        processed = processed
          .replace(/\s+/g, ' ')
          .replace(/([.!?])\s*([א-ת])/g, '$1 $2')
          .trim();
        break;
      
      case 'enhanced':
        // Basic formatting
        processed = processed
          .replace(/\s+/g, ' ')
          .trim();
        break;
      
      case 'standard':
      default:
        // No additional processing
        break;
    }

    return processed;
  };

  return {
    // State
    isProcessing,
    processingProgress,
    selectedFile,
    transcriptionResult,
    error,
    isSupported,
    
    // Computed
    fileName,
    fileSize,
    getStats,
    
    // Methods
    formatTime,
    transcribeFile,
    stopProcessing,
    clear,
    checkSupport,
    applyPostProcessing,
  };
}

