/**
 * Composable for Training Mode
 * מצב אימון המתמלל - איסוף משוב והמרתו לפרמטרים
 */

import { ref, computed } from 'vue';

// Representative training texts for algorithm improvement
// טקסטים מייצגים לאימון - מאפשרים אבחון פרמטרים מסוימים
const TRAINING_TEXTS = [
  {
    id: 'phonetics',
    title: 'אימון פונטי',
    description: 'מילים עם צלילים דומים - מאפשר אבחון שגיאות פונטיות',
    text: 'החתול הלך על הגג והכלב רץ בחצר. השמש זרחה והציפורים שרו. המים זרמו בנחל והרוח נשבה בעדינות.',
    focus: 'פונטיקה, צלילים דומים',
    targetPace: 100,
    targetVolume: 50
  },
  {
    id: 'numbers',
    title: 'אימון מספרים',
    description: 'מספרים ונתונים - מאפשר אבחון זיהוי מספרים',
    text: 'המחיר הוא מאה וחמישים שקלים. הטלפון שלי הוא אפס חמש אפס שתיים שלוש ארבע חמש שש שבע. היום הוא ה-15 לחודש ינואר שנת 2024.',
    focus: 'מספרים, תאריכים, טלפונים',
    targetPace: 90,
    targetVolume: 55
  },
  {
    id: 'technical',
    title: 'אימון טכני',
    description: 'מונחים טכניים ומילים מורכבות - מאפשר אבחון אוצר מילים',
    text: 'האלגוריתם משתמש בלמידת מכונה כדי לזהות דפוסים. המערכת כוללת ממשק משתמש אינטואיטיבי ופונקציונליות מתקדמת.',
    focus: 'מונחים טכניים, מילים מורכבות',
    targetPace: 110,
    targetVolume: 60
  },
  {
    id: 'conversation',
    title: 'אימון שיחה',
    description: 'דיאלוג טבעי - מאפשר אבחון הקשר ושיחה',
    text: 'שלום, איך אתה? אני בסדר תודה. מה שלומך? גם אני בסדר. מה התכניות שלך למחר? אני מתכנן ללכת לטיול.',
    focus: 'דיאלוג, הקשר, שיחה טבעית',
    targetPace: 120,
    targetVolume: 50
  },
  {
    id: 'emotions',
    title: 'אימון רגשות',
    description: 'מילים עם הקשר רגשי - מאפשר אבחון טון ונימה',
    text: 'אני מאוד שמח לראות אותך! זה ממש מרגש. אני נרגש מההזדמנות החדשה. זה מדהים ומרשים.',
    focus: 'רגשות, טון, נימה',
    targetPace: 100,
    targetVolume: 55
  },
  {
    id: 'mixed',
    title: 'אימון מעורב',
    description: 'שילוב של כל הסוגים - אימון כללי',
    text: 'היום ב-15 בינואר 2024, אני הולך לפגוש את החבר שלי בשעה שתיים אחר הצהריים. אנחנו מתכננים לאכול במסעדה החדשה שנפתחה ברחוב הראשי.',
    focus: 'כללי, שילוב סוגים',
    targetPace: 105,
    targetVolume: 52
  }
];

export function useTrainingMode() {
  // Training session data
  const isTrainingMode = ref(false);
  const trainingSessions = ref([]);
  const currentSession = ref(null);
  const selectedTrainingText = ref(null);
  
  // Feedback data structure
  const feedbackHistory = ref([]);
  
  // Training parameters (numerical and logical)
  const trainingParams = ref({
    // Accuracy metrics
    overallAccuracy: 0,
    wordAccuracy: 0,
    characterAccuracy: 0,
    
    // Error patterns
    commonErrors: {}, // { "wrong_word": { "correct_word": count } }
    errorFrequency: 0, // errors per 100 words
    
    // Confidence adjustments
    confidenceThreshold: 0.5, // Base threshold
    adjustedConfidence: 0.5, // Adjusted based on feedback
    
    // Language model adjustments
    languageModelWeight: 1.0,
    contextSensitivity: 0.5,
    
    // Timing metrics
    averageResponseTime: 0,
    correctionRate: 0, // corrections per minute
    
    // User-specific patterns
    userVocabulary: new Set(), // Words user commonly uses
    userPhrases: [], // Common phrases
    
    // Quality scores
    qualityScore: 0, // 0-100
    improvementRate: 0, // Rate of improvement over time
  });

  // Get available training texts
  const getTrainingTexts = () => TRAINING_TEXTS;

  // Select a training text
  const selectTrainingText = (textId) => {
    const text = TRAINING_TEXTS.find(t => t.id === textId);
    if (text) {
      selectedTrainingText.value = text;
      return text;
    }
    return null;
  };

  // Get random training text
  const getRandomTrainingText = () => {
    const randomIndex = Math.floor(Math.random() * TRAINING_TEXTS.length);
    selectedTrainingText.value = TRAINING_TEXTS[randomIndex];
    return selectedTrainingText.value;
  };

  // Start a new training session
  const startTrainingSession = (textId = null) => {
    // Select training text if provided
    if (textId) {
      selectTrainingText(textId);
    } else if (!selectedTrainingText.value) {
      // Auto-select random text if none selected
      getRandomTrainingText();
    }

    const session = {
      id: Date.now(),
      startTime: new Date(),
      transcriptions: [],
      feedbacks: [],
      corrections: [],
      trainingText: selectedTrainingText.value,
    };
    
    currentSession.value = session;
    isTrainingMode.value = true;
    
    return session;
  };

  // End current training session
  const endTrainingSession = () => {
    if (currentSession.value) {
      currentSession.value.endTime = new Date();
      currentSession.value.duration = 
        currentSession.value.endTime - currentSession.value.startTime;
      
      trainingSessions.value.push(currentSession.value);
      currentSession.value = null;
    }
    isTrainingMode.value = false;
  };

  // Add transcription with feedback
  const addTranscriptionFeedback = (originalText, correctedText, metadata = {}) => {
    if (!currentSession.value) {
      startTrainingSession();
    }

    const feedback = {
      id: Date.now(),
      timestamp: new Date(),
      original: originalText,
      corrected: correctedText,
      metadata: {
        confidence: metadata.confidence || 0.5,
        duration: metadata.duration || 0,
        wordCount: originalText.split(/\s+/).filter(w => w.length > 0).length,
        ...metadata,
      },
    };

    // Calculate accuracy metrics
    const accuracy = calculateAccuracy(originalText, correctedText);
    feedback.accuracy = accuracy;

    // Store feedback
    feedbackHistory.value.push(feedback);
    currentSession.value.feedbacks.push(feedback);
    currentSession.value.transcriptions.push({
      text: originalText,
      timestamp: feedback.timestamp,
    });

    // If there's a correction, analyze it
    if (originalText !== correctedText) {
      const correction = analyzeCorrection(originalText, correctedText);
      currentSession.value.corrections.push(correction);
      updateTrainingParams(feedback, correction);
    } else {
      // Positive feedback - no correction needed
      updateTrainingParams(feedback, null);
    }

    return feedback;
  };

  // Calculate accuracy between original and corrected text
  const calculateAccuracy = (original, corrected) => {
    if (!original && !corrected) return 1.0;
    if (!original || !corrected) return 0.0;

    const originalWords = original.trim().split(/\s+/).filter(w => w.length > 0);
    const correctedWords = corrected.trim().split(/\s+/).filter(w => w.length > 0);

    if (originalWords.length === 0) return 0.0;

    // Word-level accuracy
    let correctWords = 0;
    const maxLength = Math.max(originalWords.length, correctedWords.length);
    
    for (let i = 0; i < maxLength; i++) {
      if (i < originalWords.length && i < correctedWords.length) {
        if (originalWords[i] === correctedWords[i]) {
          correctWords++;
        }
      }
    }

    const wordAccuracy = correctWords / maxLength;

    // Character-level accuracy (Levenshtein distance)
    const charAccuracy = calculateCharacterAccuracy(original, corrected);

    return {
      word: wordAccuracy,
      character: charAccuracy,
      overall: (wordAccuracy + charAccuracy) / 2,
    };
  };

  // Calculate character-level accuracy using Levenshtein distance
  const calculateCharacterAccuracy = (str1, str2) => {
    const len1 = str1.length;
    const len2 = str2.length;
    
    if (len1 === 0) return len2 === 0 ? 1.0 : 0.0;
    if (len2 === 0) return 0.0;

    // Simple character matching
    let matches = 0;
    const minLen = Math.min(len1, len2);
    
    for (let i = 0; i < minLen; i++) {
      if (str1[i] === str2[i]) {
        matches++;
      }
    }

    return matches / Math.max(len1, len2);
  };

  // Analyze correction to extract error patterns
  const analyzeCorrection = (original, corrected) => {
    const originalWords = original.trim().split(/\s+/).filter(w => w.length > 0);
    const correctedWords = corrected.trim().split(/\s+/).filter(w => w.length > 0);

    const errors = [];
    const maxLength = Math.max(originalWords.length, correctedWords.length);

    for (let i = 0; i < maxLength; i++) {
      const origWord = originalWords[i] || '';
      const corrWord = correctedWords[i] || '';

      if (origWord !== corrWord) {
        errors.push({
          original: origWord,
          corrected: corrWord,
          type: determineErrorType(origWord, corrWord),
        });
      }
    }

    return {
      errors,
      errorCount: errors.length,
      totalWords: maxLength,
    };
  };

  // Determine type of error
  const determineErrorType = (original, corrected) => {
    if (!original) return 'insertion';
    if (!corrected) return 'deletion';
    
    // Check if it's a partial match (typo)
    const similarity = calculateSimilarity(original, corrected);
    if (similarity > 0.5) return 'typo';
    
    // Check if words are similar (phonetic error)
    if (arePhoneticallySimilar(original, corrected)) return 'phonetic';
    
    return 'substitution';
  };

  // Calculate similarity between two strings
  const calculateSimilarity = (str1, str2) => {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    const distance = levenshteinDistance(str1, str2);
    return (longer.length - distance) / longer.length;
  };

  // Simple Levenshtein distance
  const levenshteinDistance = (str1, str2) => {
    const matrix = [];
    const len1 = str1.length;
    const len2 = str2.length;

    for (let i = 0; i <= len2; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= len1; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= len2; i++) {
      for (let j = 1; j <= len1; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }

    return matrix[len2][len1];
  };

  // Check if words are phonetically similar (simplified)
  const arePhoneticallySimilar = (word1, word2) => {
    // This is a simplified check - in a real implementation,
    // you'd use a phonetic algorithm like Soundex or Metaphone
    const similarity = calculateSimilarity(word1, word2);
    return similarity > 0.6;
  };

  // Update training parameters based on feedback
  const updateTrainingParams = (feedback, correction) => {
    const params = trainingParams.value;

    // Update accuracy metrics
    if (feedback.accuracy) {
      const totalFeedbacks = feedbackHistory.value.length;
      const currentOverall = params.overallAccuracy;
      const newAccuracy = feedback.accuracy.overall;
      
      // Moving average
      params.overallAccuracy = 
        (currentOverall * (totalFeedbacks - 1) + newAccuracy) / totalFeedbacks;
      
      params.wordAccuracy = 
        (params.wordAccuracy * (totalFeedbacks - 1) + feedback.accuracy.word) / totalFeedbacks;
      
      params.characterAccuracy = 
        (params.characterAccuracy * (totalFeedbacks - 1) + feedback.accuracy.character) / totalFeedbacks;
    }

    // Update error patterns
    if (correction && correction.errors) {
      correction.errors.forEach(error => {
        if (!params.commonErrors[error.original]) {
          params.commonErrors[error.original] = {};
        }
        if (!params.commonErrors[error.original][error.corrected]) {
          params.commonErrors[error.original][error.corrected] = 0;
        }
        params.commonErrors[error.original][error.corrected]++;
      });

      // Calculate error frequency
      const totalWords = feedbackHistory.value.reduce((sum, f) => 
        sum + (f.metadata.wordCount || 0), 0);
      const totalErrors = feedbackHistory.value.reduce((sum, f) => {
        const session = trainingSessions.value.find(s => 
          s.feedbacks.some(fb => fb.id === f.id));
        if (session) {
          return sum + session.corrections.reduce((s, c) => s + c.errorCount, 0);
        }
        return sum;
      }, 0);
      
      params.errorFrequency = totalWords > 0 ? (totalErrors / totalWords) * 100 : 0;
    }

    // Adjust confidence threshold based on accuracy
    if (feedback.accuracy) {
      const accuracyDiff = feedback.accuracy.overall - params.overallAccuracy;
      // If accuracy is improving, we can lower threshold slightly
      // If accuracy is decreasing, raise threshold
      params.adjustedConfidence = Math.max(0.1, Math.min(0.9, 
        params.confidenceThreshold + (accuracyDiff * 0.1)));
    }

    // Update quality score (0-100)
    params.qualityScore = Math.round(
      params.overallAccuracy * 100 - params.errorFrequency
    );
    params.qualityScore = Math.max(0, Math.min(100, params.qualityScore));

    // Extract user vocabulary
    if (feedback.corrected) {
      const words = feedback.corrected.trim().split(/\s+/).filter(w => w.length > 0);
      words.forEach(word => {
        params.userVocabulary.add(word);
      });
    }

    // Handle metadata comparison (pace, volume)
    if (feedback.metadata.pace !== undefined && feedback.metadata.targetPace !== undefined) {
      const paceDiff = feedback.metadata.pace - feedback.metadata.targetPace;
      const paceAccuracy = 1 - Math.min(1, Math.abs(paceDiff) / 50); // Normalize to 0-1
      
      // Learn from pace patterns - adjust context sensitivity based on pace accuracy
      // If user consistently speaks at wrong pace, we might need different recognition settings
      if (paceAccuracy < 0.7) {
        // If pace is off, adjust context sensitivity (slower pace might need more context)
        params.contextSensitivity = Math.max(0.3, Math.min(0.8, 
          params.contextSensitivity + (paceDiff < 0 ? 0.05 : -0.05)));
      }
    }
    
    if (feedback.metadata.volume !== undefined && feedback.metadata.targetVolume !== undefined) {
      const volumeDiff = feedback.metadata.volume - feedback.metadata.targetVolume;
      const volumeAccuracy = 1 - Math.min(1, Math.abs(volumeDiff) / 50);
      
      // Learn from volume patterns - adjust confidence threshold
      // Lower volume might need lower confidence threshold, higher volume might need higher
      if (volumeAccuracy < 0.7) {
        params.adjustedConfidence = Math.max(0.1, Math.min(0.9,
          params.adjustedConfidence + (volumeDiff < 0 ? -0.02 : 0.02)));
      }
    }

    // Calculate improvement rate
    if (feedbackHistory.value.length > 1) {
      const recent = feedbackHistory.value.slice(-10);
      const older = feedbackHistory.value.slice(0, -10);
      
      if (older.length > 0) {
        const recentAvg = recent.reduce((sum, f) => 
          sum + (f.accuracy?.overall || 0), 0) / recent.length;
        const olderAvg = older.reduce((sum, f) => 
          sum + (f.accuracy?.overall || 0), 0) / older.length;
        
        params.improvementRate = recentAvg - olderAvg;
      }
    }
  };

  // Get training statistics
  const getTrainingStats = computed(() => {
    return {
      totalSessions: trainingSessions.value.length,
      totalFeedbacks: feedbackHistory.value.length,
      currentSessionDuration: currentSession.value 
        ? Date.now() - currentSession.value.startTime 
        : 0,
      params: trainingParams.value,
    };
  });

  // Get user-friendly feedback display
  const getFeedbackDisplay = computed(() => {
    const params = trainingParams.value;
    
    return {
      accuracy: {
        overall: Math.round(params.overallAccuracy * 100),
        word: Math.round(params.wordAccuracy * 100),
        character: Math.round(params.characterAccuracy * 100),
      },
      quality: params.qualityScore,
      improvement: params.improvementRate > 0 ? 'משתפר' : 
                   params.improvementRate < 0 ? 'יורד' : 'יציב',
      commonErrors: Object.entries(params.commonErrors)
        .slice(0, 5)
        .map(([wrong, corrections]) => ({
          wrong,
          mostCommon: Object.entries(corrections)
            .sort((a, b) => b[1] - a[1])[0]?.[0] || '',
          count: Object.values(corrections).reduce((a, b) => a + b, 0),
        })),
    };
  });

  // Export training parameters for use in recognition algorithm
  const exportTrainingParams = () => {
    return {
      ...trainingParams.value,
      userVocabulary: Array.from(trainingParams.value.userVocabulary),
      // Convert common errors to a more usable format
      errorCorrections: Object.entries(trainingParams.value.commonErrors).map(([wrong, corrections]) => ({
        wrong,
        corrections: Object.entries(corrections).map(([correct, count]) => ({
          correct,
          count,
          confidence: count / Object.values(corrections).reduce((a, b) => a + b, 0),
        })),
      })),
    };
  };

  // Get parameters for recognition algorithm adjustment
  const getRecognitionParams = () => {
    const params = trainingParams.value;
    return {
      // Confidence threshold adjustment
      confidenceThreshold: params.adjustedConfidence,
      
      // Language model adjustments (if supported by recognition API)
      languageModelWeight: params.languageModelWeight,
      contextSensitivity: params.contextSensitivity,
      
      // User-specific vocabulary (could be used for custom dictionary)
      userVocabulary: Array.from(params.userVocabulary),
      
      // Error correction mappings
      errorCorrections: Object.entries(params.commonErrors).reduce((acc, [wrong, corrections]) => {
        const mostCommon = Object.entries(corrections)
          .sort((a, b) => b[1] - a[1])[0];
        if (mostCommon) {
          acc[wrong] = {
            suggested: mostCommon[0],
            confidence: mostCommon[1] / Object.values(corrections).reduce((a, b) => a + b, 0),
          };
        }
        return acc;
      }, {}),
    };
  };

  // Reset training data
  const resetTraining = () => {
    feedbackHistory.value = [];
    trainingSessions.value = [];
    currentSession.value = null;
    isTrainingMode.value = false;
    selectedTrainingText.value = null;
    
    // Reset to defaults
    trainingParams.value = {
      overallAccuracy: 0,
      wordAccuracy: 0,
      characterAccuracy: 0,
      commonErrors: {},
      errorFrequency: 0,
      confidenceThreshold: 0.5,
      adjustedConfidence: 0.5,
      languageModelWeight: 1.0,
      contextSensitivity: 0.5,
      averageResponseTime: 0,
      correctionRate: 0,
      userVocabulary: new Set(),
      userPhrases: [],
      qualityScore: 0,
      improvementRate: 0,
    };
  };

  return {
    // State
    isTrainingMode,
    trainingSessions,
    currentSession,
    feedbackHistory,
    trainingParams,
    selectedTrainingText,
    
    // Computed
    getTrainingStats,
    getFeedbackDisplay,
    
    // Methods
    getTrainingTexts,
    selectTrainingText,
    getRandomTrainingText,
    startTrainingSession,
    endTrainingSession,
    addTranscriptionFeedback,
    resetTraining,
    exportTrainingParams,
    getRecognitionParams,
  };
}

