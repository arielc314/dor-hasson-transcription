/**
 * Composable for Speech Recognition
 * ניהול לוגיקת תמלול קולי - ארכיטקטורה ברורה
 */

import { ref, computed, onMounted, onUnmounted } from 'vue';

export function useSpeechRecognition() {
  const transcriptionText = ref('');
  const isListening = ref(false);
  const isSupported = ref(false);
  const hasError = ref(false);
  const listeningTime = ref(0);
  
  let recognition = null;
  let timeInterval = null;

  // Computed properties
  const wordCount = computed(() => {
    const text = transcriptionText.value.trim();
    if (!text) return 0;
    return text.split(/\s+/).filter((word) => word.length > 0).length;
  });

  const characterCount = computed(() => {
    return transcriptionText.value.length;
  });

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Initialize recognition
  const initializeRecognition = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (SpeechRecognition) {
      isSupported.value = true;
      recognition = new SpeechRecognition();
      recognition.lang = 'he-IL';
      recognition.continuous = true;
      recognition.interimResults = true;

      setupRecognitionHandlers();
    } else {
      isSupported.value = false;
      hasError.value = true;
    }
  };

  // Setup recognition event handlers
  const setupRecognitionHandlers = () => {
    if (!recognition) return;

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

      transcriptionText.value = finalTranscript + interimTranscript;
    };

    recognition.onerror = (event) => {
      console.error('Recognition error:', event.error);
      hasError.value = true;
      stopListening();

      // Reset error for no-speech (expected behavior)
      if (event.error === 'no-speech') {
        hasError.value = false;
      }
    };

    recognition.onend = () => {
      if (isListening.value) {
        // Restart if still supposed to be listening
        try {
          recognition.start();
        } catch (e) {
          console.error('Error restarting recognition:', e);
          isListening.value = false;
        }
      }
    };
  };

  // Start listening
  const startListening = () => {
    if (!recognition || isListening.value) return;

    try {
      recognition.start();
      isListening.value = true;
      hasError.value = false;

      // Start timer
      timeInterval = setInterval(() => {
        listeningTime.value++;
      }, 1000);
    } catch (error) {
      console.error('Error starting recognition:', error);
      hasError.value = true;
      isListening.value = false;
    }
  };

  // Stop listening
  const stopListening = () => {
    if (recognition && isListening.value) {
      recognition.stop();
      isListening.value = false;

      if (timeInterval) {
        clearInterval(timeInterval);
        timeInterval = null;
      }
    }
  };

  // Toggle listening state
  const toggleListening = () => {
    if (!recognition) return;

    if (isListening.value) {
      stopListening();
    } else {
      startListening();
    }
  };

  // Clear transcription text
  const clearText = () => {
    transcriptionText.value = '';
    listeningTime.value = 0;
  };

  // Copy to clipboard
  const copyToClipboard = async () => {
    if (!transcriptionText.value) return;

    try {
      await navigator.clipboard.writeText(transcriptionText.value);
      return true;
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      return false;
    }
  };

  // Lifecycle hooks
  onMounted(() => {
    initializeRecognition();
  });

  onUnmounted(() => {
    stopListening();
    if (timeInterval) {
      clearInterval(timeInterval);
    }
  });

  return {
    // State
    transcriptionText,
    isListening,
    isSupported,
    hasError,
    listeningTime,
    
    // Computed
    wordCount,
    characterCount,
    
    // Methods
    formatTime,
    toggleListening,
    startListening,
    stopListening,
    clearText,
    copyToClipboard,
  };
}

