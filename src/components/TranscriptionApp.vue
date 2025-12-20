<template>
  <div class="transcription-container">
    <!-- Clickable cat in bottom left -->
    <button
      class="clickable-cat"
      @click="spawnRandomCat"
      aria-label="Spawn random cat animation"
      type="button"
    >
      🐱
    </button>

    <div class="transcription-card">
      <!-- Card Header -->
      <header class="card-header">
        <h2 class="card-title">🎤 תמלול בזמן אמת</h2>
        <div
          class="status-indicator"
          :class="{ active: isListening, error: hasError }"
          role="status"
          :aria-live="isListening ? 'polite' : 'off'"
        >
          <span v-if="isListening">🔴 מתמלל...</span>
          <span v-else-if="hasError">❌ שגיאה</span>
          <span v-else>⚪ מוכן</span>
        </div>
      </header>

      <!-- Mode Selector -->
      <section class="mode-selector" aria-label="בחירת מצב תמלול">
        <button
          @click="transcriptionMode = 'regular'"
          class="mode-btn"
          :class="{ active: transcriptionMode === 'regular' }"
          :aria-pressed="transcriptionMode === 'regular'"
        >
          🎤 תמלול בזמן אמת
        </button>
        <button
          @click="transcriptionMode = 'file'"
          class="mode-btn"
          :class="{ active: transcriptionMode === 'file' }"
          :aria-pressed="transcriptionMode === 'file'"
        >
          📁 תמלול קובץ שמע
        </button>
        <button
          @click="transcriptionMode = 'training'"
          class="mode-btn"
          :class="{ active: transcriptionMode === 'training' }"
          :aria-pressed="transcriptionMode === 'training'"
        >
          🎓 מצב אימון
        </button>
      </section>

      <!-- Controls Section -->
      <section class="controls" aria-label="תפעול תמלול">
        <button
          v-if="transcriptionMode === 'regular'"
          @click="toggleListening"
          :disabled="!isSupported"
          class="control-btn control-btn--primary"
          :class="{ 'control-btn--listening': isListening }"
          :aria-pressed="isListening"
          aria-label="התחל או עצור תמלול"
        >
          <span v-if="isListening">⏸️ עצור תמלול</span>
          <span v-else>▶️ התחל תמלול</span>
        </button>
        <button
          v-else-if="transcriptionMode === 'training'"
          @click="toggleListening"
          :disabled="!isSupported || !isTrainingMode"
          class="control-btn control-btn--primary"
          :class="{ 'control-btn--listening': isListening }"
          :aria-pressed="isListening"
          aria-label="התחל או עצור תמלול אימון"
        >
          <span v-if="isListening">⏸️ עצור תמלול</span>
          <span v-else>▶️ התחל תמלול</span>
        </button>
        <button
          @click="handleClear"
          :disabled="!transcriptionText"
          class="control-btn control-btn--secondary"
          aria-label="נקה טקסט"
        >
          🗑️ נקה
        </button>
        <button
          @click="handleCopy"
          :disabled="!transcriptionText"
          class="control-btn control-btn--secondary"
          :aria-label="copySuccess ? 'הועתק בהצלחה' : 'העתק לבד'"
        >
          <span v-if="copySuccess">✅ הועתק!</span>
          <span v-else>📋 העתק</span>
        </button>
        <div class="export-dropdown" v-if="transcriptionText">
          <button
            @click="showExportMenu = !showExportMenu"
            class="control-btn control-btn--secondary export-btn"
            aria-label="ייצא תמלול"
          >
            📤 ייצא
            <span class="dropdown-arrow">▼</span>
          </button>
          <div v-if="showExportMenu" class="export-menu">
            <button
              @click="handleExport('txt')"
              class="export-menu-item"
              :disabled="exportTranscription.isExporting"
            >
              📄 ייצא כטקסט (TXT)
            </button>
            <button
              @click="handleExport('pdf')"
              class="export-menu-item"
              :disabled="exportTranscription.isExporting"
            >
              📑 ייצא כ-PDF
            </button>
            <button
              @click="handleExport('doc')"
              class="export-menu-item"
              :disabled="exportTranscription.isExporting"
            >
              📝 ייצא כ-Word (DOC)
            </button>
          </div>
        </div>
      </section>

      <!-- Error Message -->
      <div
        v-if="!isSupported && transcriptionMode !== 'file'"
        class="error-message"
        role="alert"
      >
        <p>⚠️ הדפדפן שלך לא תומך בתמלול קולי.</p>
        <p>אנא השתמש ב-Chrome או Edge לקבלת התוצאות הטובות ביותר.</p>
      </div>

      <!-- File Transcription Mode Section -->
      <section
        v-if="transcriptionMode === 'file'"
        class="file-transcription-section"
        aria-label="תמלול קובץ שמע"
      >
        <!-- File Upload Area -->
        <div class="file-upload-area">
          <div class="file-upload-header">
            <h3 class="section-title">📁 העלאת קובץ שמע</h3>
            <div
              v-if="fileTranscription.isProcessing"
              class="processing-status"
            >
              <span class="status-dot active"></span>
              <span>מעבד...</span>
            </div>
          </div>

          <!-- File Input -->
          <div class="file-input-wrapper">
            <input
              type="file"
              ref="fileInputRef"
              @change="handleFileSelect"
              accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac,.webm"
              class="file-input"
              :disabled="fileTranscription.isProcessing"
              aria-label="בחר קובץ שמע"
            />
            <div
              v-if="!fileTranscription.selectedFile"
              class="file-drop-zone"
              @click="fileInputRef?.click()"
              @dragover.prevent="isDragging = true"
              @dragleave.prevent="isDragging = false"
              @drop.prevent="handleFileDrop"
              :class="{ dragging: isDragging }"
            >
              <span class="drop-zone-icon">📁</span>
              <span class="drop-zone-text"
                >גרור קובץ שמע לכאן או לחץ לבחירה</span
              >
              <span class="drop-zone-hint"
                >תומך ב: MP3, WAV, OGG, M4A, AAC, FLAC, WEBM</span
              >
            </div>

            <!-- Selected File Display -->
            <div v-else class="selected-file-display">
              <div class="file-info">
                <span class="file-icon">🎵</span>
                <div class="file-details">
                  <div class="file-name">{{ fileTranscription.fileName }}</div>
                  <div class="file-size">
                    {{ fileTranscription.fileSize }} MB
                  </div>
                </div>
                <button
                  @click="fileTranscription.clear()"
                  class="remove-file-btn"
                  :disabled="fileTranscription.isProcessing"
                  aria-label="הסר קובץ"
                >
                  ✕
                </button>
              </div>
            </div>
          </div>

          <!-- Transcription Type Selector -->
          <div
            v-if="fileTranscription.selectedFile"
            class="transcription-type-selector"
          >
            <label class="type-selector-label">סוג תמלול:</label>
            <div class="type-buttons">
              <button
                v-for="type in transcriptionTypes"
                :key="type.id"
                @click="selectedTranscriptionType = type.id"
                class="type-btn"
                :class="{ active: selectedTranscriptionType === type.id }"
                :disabled="fileTranscription.isProcessing"
              >
                <span class="type-icon">{{ type.icon }}</span>
                <span class="type-name">{{ type.name }}</span>
                <span class="type-desc">{{ type.description }}</span>
              </button>
            </div>
          </div>

          <!-- Progress Bar -->
          <div v-if="fileTranscription.isProcessing" class="progress-section">
            <div class="progress-bar">
              <div
                class="progress-fill"
                :style="{ width: `${fileTranscription.processingProgress}%` }"
              ></div>
            </div>
            <div class="progress-text">
              מתמלל... {{ fileTranscription.processingProgress }}%
            </div>
          </div>

          <!-- File Transcription Controls -->
          <div v-if="fileTranscription.selectedFile" class="file-controls">
            <button
              v-if="!fileTranscription.isProcessing"
              @click="handleStartFileTranscription"
              class="control-btn control-btn--primary"
              :disabled="!fileTranscription.isSupported"
            >
              ▶️ התחל תמלול
            </button>
            <button
              v-else
              @click="fileTranscription.stopProcessing()"
              class="control-btn control-btn--secondary"
            >
              ⏸️ עצור תמלול
            </button>
          </div>

          <!-- Error Display -->
          <div
            v-if="fileTranscription.error"
            class="error-message"
            role="alert"
          >
            <p>❌ {{ fileTranscription.error }}</p>
          </div>

          <!-- File Transcription Result -->
          <div
            v-if="fileTranscription.transcriptionResult"
            class="file-transcription-result"
          >
            <div class="result-header">
              <h4>📝 תוצאות התמלול</h4>
              <div class="result-actions">
                <div class="result-stats">
                  <span>{{ fileTranscription.getStats.wordCount }} מילים</span>
                  <span
                    >{{ fileTranscription.getStats.characterCount }} תווים</span
                  >
                </div>
                <div class="export-dropdown">
                  <button
                    @click="showFileExportMenu = !showFileExportMenu"
                    class="export-btn-small"
                    aria-label="ייצא תמלול"
                  >
                    📤 ייצא
                    <span class="dropdown-arrow">▼</span>
                  </button>
                  <div v-if="showFileExportMenu" class="export-menu">
                    <button
                      @click="handleFileExport('txt')"
                      class="export-menu-item"
                      :disabled="exportTranscription.isExporting"
                    >
                      📄 ייצא כטקסט (TXT)
                    </button>
                    <button
                      @click="handleFileExport('pdf')"
                      class="export-menu-item"
                      :disabled="exportTranscription.isExporting"
                    >
                      📑 ייצא כ-PDF
                    </button>
                    <button
                      @click="handleFileExport('doc')"
                      class="export-menu-item"
                      :disabled="exportTranscription.isExporting"
                    >
                      📝 ייצא כ-Word (DOC)
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <textarea
              :value="fileTranscription.transcriptionResult"
              @input="
                fileTranscription.transcriptionResult = $event.target.value
              "
              class="transcription-text file-transcription-text"
              placeholder="התמלול יופיע כאן..."
              readonly
            ></textarea>
          </div>
        </div>
      </section>

      <!-- Training Mode Section -->
      <section
        v-if="transcriptionMode === 'training'"
        class="training-section"
        aria-label="מצב אימון"
      >
        <!-- Training Status Bar -->
        <div class="training-status-bar">
          <div class="training-status-info">
            <h3 class="training-title">🎓 מצב אימון</h3>
            <div v-if="isTrainingMode" class="training-status-indicator">
              <span class="status-dot active"></span>
              <span class="status-text">פעיל</span>
            </div>
            <div v-else class="training-status-indicator">
              <span class="status-dot"></span>
              <span class="status-text">מוכן</span>
            </div>
          </div>
          <div class="training-status-controls">
            <button
              @click="handleStartTraining"
              v-if="!isTrainingMode"
              class="training-btn-primary"
              :disabled="!selectedTrainingText"
              :title="
                !selectedTrainingText ? 'בחר טקסט אימון תחילה' : 'התחל אימון'
              "
            >
              <span class="btn-icon">▶</span>
              <span class="btn-text">התחל</span>
            </button>
            <button
              @click="handleEndTraining"
              v-else
              class="training-btn-secondary"
              title="סיים אימון"
            >
              <span class="btn-icon">⏸</span>
              <span class="btn-text">סיים</span>
            </button>
            <button
              @click="handleResetTraining"
              class="training-btn-reset"
              title="איפוס נתונים"
            >
              <span class="btn-icon">↻</span>
            </button>
          </div>
        </div>

        <!-- Quick Stats (Compact) -->
        <div
          v-if="isTrainingMode || getTrainingStats.totalFeedbacks > 0"
          class="training-quick-stats"
        >
          <div class="quick-stat">
            <div class="quick-stat-value">
              {{ getFeedbackDisplay.accuracy.overall }}%
            </div>
            <div class="quick-stat-label">דיוק</div>
          </div>
          <div class="quick-stat">
            <div class="quick-stat-value">{{ getFeedbackDisplay.quality }}</div>
            <div class="quick-stat-label">איכות</div>
          </div>
          <div class="quick-stat">
            <div class="quick-stat-value">
              {{ getTrainingStats.totalFeedbacks }}
            </div>
            <div class="quick-stat-label">משובים</div>
          </div>
          <div
            class="quick-stat"
            v-if="getFeedbackDisplay.improvement !== 'יציב'"
          >
            <div
              class="quick-stat-value"
              :class="
                getFeedbackDisplay.improvement === 'משתפר'
                  ? 'positive'
                  : 'negative'
              "
            >
              {{ getFeedbackDisplay.improvement === "משתפר" ? "↑" : "↓" }}
            </div>
            <div class="quick-stat-label">מגמה</div>
          </div>
        </div>

        <!-- Text Selection (Compact) -->
        <div v-if="!isTrainingMode" class="training-text-selection-compact">
          <div class="text-selection-header">
            <h4 class="text-selection-title">בחר טקסט אימון</h4>
            <button
              @click="showInstructions = !showInstructions"
              class="help-toggle"
              :aria-expanded="showInstructions"
              title="הצג/הסתר הוראות"
            >
              <span>{{ showInstructions ? "✕" : "?" }}</span>
            </button>
          </div>

          <div v-if="showInstructions" class="instructions-compact">
            <p>
              בחר טקסט, קרא אותו בקול. המערכת תשווה אוטומטית את התמלול לטקסט
              המטרה ותציג תוצאות השוואה של דיוק, קצב דיבור ועוצמה.
            </p>
          </div>

          <div class="training-texts-compact">
            <button
              v-for="text in trainingTexts"
              :key="text.id"
              class="text-option-btn"
              :class="{ selected: selectedTrainingText?.id === text.id }"
              @click="handleSelectTrainingText(text.id)"
              :title="text.description"
            >
              <span class="text-option-title">{{ text.title }}</span>
              <span class="text-option-focus">{{ text.focus }}</span>
            </button>
          </div>
        </div>

        <!-- Active Training View -->
        <div v-if="isTrainingMode" class="training-active-view">
          <!-- Real-time Metrics (Compact) -->
          <div v-if="isListening" class="training-metrics-compact">
            <div class="metric-compact">
              <div class="metric-label">עוצמה</div>
              <div class="metric-value">{{ currentVolume }}%</div>
              <div class="metric-bar">
                <div
                  class="metric-bar-fill"
                  :style="{
                    width: `${currentVolume}%`,
                    backgroundColor: volumeLevel.color,
                  }"
                ></div>
              </div>
              <div v-if="selectedTrainingText" class="metric-target-compact">
                יעד: {{ selectedTrainingText.targetVolume }}%
              </div>
            </div>
            <div class="metric-compact">
              <div class="metric-label">קצב</div>
              <div class="metric-value">{{ speechPace }}</div>
              <div class="metric-bar">
                <div
                  class="metric-bar-fill"
                  :style="{
                    width: `${Math.min(100, (speechPace / 200) * 100)}%`,
                    backgroundColor: paceLevel.color,
                  }"
                ></div>
              </div>
              <div v-if="selectedTrainingText" class="metric-target-compact">
                יעד: {{ selectedTrainingText.targetPace }}
              </div>
            </div>
          </div>

          <!-- Selected Text Display (Compact) -->
          <div v-if="selectedTrainingText" class="selected-text-compact">
            <div class="text-compact-header">
              <span class="text-compact-badge">{{
                selectedTrainingText.focus
              }}</span>
            </div>
            <div class="text-compact-content">
              <p>{{ selectedTrainingText.text }}</p>
            </div>
          </div>

          <!-- Comparison Results (Auto) -->
          <div v-if="lastComparisonResult" class="comparison-results-compact">
            <div class="comparison-header">
              <h4 class="comparison-title">📊 תוצאות השוואה</h4>
            </div>
            <div class="comparison-metrics">
              <div class="comparison-metric">
                <span class="metric-label-compact">דיוק טקסט</span>
                <span
                  class="metric-value-compact"
                  :class="getAccuracyClass(lastComparisonResult.textAccuracy)"
                >
                  {{ Math.round(lastComparisonResult.textAccuracy * 100) }}%
                </span>
              </div>
              <div class="comparison-metric">
                <span class="metric-label-compact">קצב דיבור</span>
                <span
                  class="metric-value-compact"
                  :class="getPaceClass(lastComparisonResult.paceDiff)"
                >
                  {{ lastComparisonResult.actualPace }} (יעד:
                  {{ selectedTrainingText.targetPace }})
                </span>
              </div>
              <div class="comparison-metric">
                <span class="metric-label-compact">עוצמה</span>
                <span
                  class="metric-value-compact"
                  :class="getVolumeClass(lastComparisonResult.volumeDiff)"
                >
                  {{ lastComparisonResult.actualVolume }}% (יעד:
                  {{ selectedTrainingText.targetVolume }}%)
                </span>
              </div>
            </div>
            <div
              v-if="
                lastComparisonResult.recommendations &&
                lastComparisonResult.recommendations.length > 0
              "
              class="recommendations"
            >
              <div class="recommendations-header">💡 המלצות לשיפור</div>
              <ul class="recommendations-list">
                <li
                  v-for="(rec, idx) in lastComparisonResult.recommendations"
                  :key="idx"
                >
                  {{ rec }}
                </li>
              </ul>
            </div>
          </div>
        </div>

        <!-- Common Errors (Compact) -->
        <div
          v-if="getFeedbackDisplay.commonErrors.length > 0"
          class="common-errors-compact"
        >
          <div class="errors-header">
            <span class="errors-title-compact">שגיאות נפוצות</span>
            <span class="errors-count"
              >({{ getFeedbackDisplay.commonErrors.length }})</span
            >
          </div>
          <div class="errors-list-compact">
            <div
              v-for="(error, index) in getFeedbackDisplay.commonErrors"
              :key="index"
              class="error-item-compact"
            >
              <span class="error-wrong-compact">{{ error.wrong }}</span>
              <span class="error-arrow-compact">→</span>
              <span class="error-correct-compact">{{ error.mostCommon }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Transcription Area -->
      <section
        v-if="transcriptionMode !== 'file'"
        class="transcription-area"
        aria-label="אזור תמלול"
      >
        <textarea
          v-model="transcriptionText"
          placeholder="הטקסט המתומלל יופיע כאן... 🐱"
          readonly
          class="transcription-text"
          :aria-label="`תמלול: ${wordCount} מילים, ${characterCount} תווים`"
        ></textarea>
      </section>

      <!-- Statistics -->
      <section
        v-if="transcriptionMode !== 'file'"
        class="stats"
        aria-label="סטטיסטיקות תמלול"
      >
        <div class="stat-item">
          <span class="stat-label">מילים</span>
          <span class="stat-value">
            {{ wordCount }}
            <span class="cat-emoji-small" aria-hidden="true">🐱</span>
          </span>
        </div>
        <div class="stat-item">
          <span class="stat-label">תווים</span>
          <span class="stat-value">{{ characterCount }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">זמן תמלול</span>
          <span class="stat-value">{{ formatTime(listeningTime) }}</span>
        </div>
      </section>

      <!-- File Transcription Statistics -->
      <section
        v-if="
          transcriptionMode === 'file' && fileTranscription.transcriptionResult
        "
        class="stats"
        aria-label="סטטיסטיקות תמלול קובץ"
      >
        <div class="stat-item">
          <span class="stat-label">מילים</span>
          <span class="stat-value">
            {{ fileTranscription.getStats.wordCount }}
            <span class="cat-emoji-small" aria-hidden="true">🐱</span>
          </span>
        </div>
        <div class="stat-item">
          <span class="stat-label">תווים</span>
          <span class="stat-value">{{
            fileTranscription.getStats.characterCount
          }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">תווים ללא רווחים</span>
          <span class="stat-value">{{
            fileTranscription.getStats.characterCountNoSpaces
          }}</span>
        </div>
      </section>
    </div>

    <!-- Random cats that appear during transcription -->
    <div
      v-for="(cat, index) in randomCats"
      :key="index"
      class="random-cat"
      :style="cat.style"
      aria-hidden="true"
    >
      {{ cat.emoji }}
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onUnmounted, onMounted, computed } from "vue";
import { useSpeechRecognition } from "../composables/useSpeechRecognition";
import { useAnimations } from "../composables/useAnimations";
import { useTrainingMode } from "../composables/useTrainingMode";
import { useAudioMetrics } from "../composables/useAudioMetrics";
import { useAudioFileTranscription } from "../composables/useAudioFileTranscription";
import { useExportTranscription } from "../composables/useExportTranscription";

// Use composables
const {
  transcriptionText,
  isListening,
  isSupported,
  hasError,
  listeningTime,
  wordCount,
  characterCount,
  formatTime,
  toggleListening,
  startListening,
  stopListening,
  clearText,
  copyToClipboard,
} = useSpeechRecognition();

const { randomCats, spawnRandomCat, maybeSpawnCat } = useAnimations();

// Training mode
const {
  isTrainingMode,
  trainingParams,
  getTrainingStats,
  getFeedbackDisplay,
  startTrainingSession,
  endTrainingSession,
  addTranscriptionFeedback,
  resetTraining,
  getTrainingTexts,
  selectTrainingText,
  getRandomTrainingText,
  selectedTrainingText,
} = useTrainingMode();

// Audio metrics
const {
  currentVolume,
  averageVolume,
  speechPace,
  isAnalyzing,
  volumeLevel,
  paceLevel,
  initializeAudioAnalysis,
  stopAudioAnalysis,
  updateSpeechPace,
  resetMetrics,
} = useAudioMetrics();

// File transcription
const fileTranscription = useAudioFileTranscription();
const fileInputRef = ref(null);
const isDragging = ref(false);
const selectedTranscriptionType = ref("standard");

// Export functionality
const exportTranscription = useExportTranscription();
const showExportMenu = ref(false);
const showFileExportMenu = ref(false);

// Transcription types
const transcriptionTypes = [
  {
    id: "standard",
    name: "תמלול רגיל",
    icon: "📝",
    description: "תמלול בסיסי מהיר",
  },
  {
    id: "enhanced",
    name: "תמלול משופר",
    icon: "✨",
    description: "תמלול מדויק יותר עם עיבוד",
  },
  {
    id: "professional",
    name: "תמלול מקצועי",
    icon: "🎯",
    description: "תמלול ברמה הגבוהה ביותר",
  },
];

// Local state
const copySuccess = ref(false);
const transcriptionMode = ref("regular"); // 'regular', 'file', or 'training'

// Training state
const originalTranscription = ref("");
const showInstructions = ref(true);
const trainingTexts = getTrainingTexts();
const lastComparisonResult = ref(null);

// Helper function to get color for text card
const getTextColor = (textId) => {
  const colors = {
    phonetics: "rgba(14, 165, 233, 0.2)",
    numbers: "rgba(236, 72, 153, 0.2)",
    technical: "rgba(249, 115, 22, 0.2)",
    conversation: "rgba(16, 185, 129, 0.2)",
    emotions: "rgba(139, 92, 246, 0.2)",
    mixed: "rgba(59, 130, 246, 0.2)",
  };
  return colors[textId] || "rgba(156, 163, 175, 0.2)";
};

// Track if we've already compared for this session
const hasComparedThisSession = ref(false);

// Watch for transcription updates and spawn cats during active listening
watch([transcriptionText, isListening], ([newText, listening]) => {
  if (listening && newText) {
    // Spawn cat with 30% probability when transcription updates
    maybeSpawnCat(0.7);

    // Update original transcription in training mode
    if (transcriptionMode.value === "training" && isTrainingMode.value) {
      originalTranscription.value = newText;
      hasComparedThisSession.value = false; // Reset comparison flag when new text comes in

      // Update speech pace
      if (listeningTime.value > 0) {
        updateSpeechPace(wordCount.value, listeningTime.value);
      }
    }
  } else if (
    !listening &&
    isTrainingMode.value &&
    transcriptionMode.value === "training" &&
    !hasComparedThisSession.value
  ) {
    // When listening stops in training mode, automatically compare
    // Use a small delay to ensure metrics are captured
    setTimeout(() => {
      if (
        newText &&
        selectedTrainingText.value &&
        !hasComparedThisSession.value
      ) {
        performAutomaticComparison(newText);
        hasComparedThisSession.value = true;
      }
    }, 300);
  }
});

// Watch listening time for pace updates in training mode
watch([listeningTime, wordCount], ([time, words]) => {
  if (isTrainingMode.value && isListening.value && time > 0) {
    updateSpeechPace(words, time);
  }
});

// Handle clear with confirmation
const handleClear = () => {
  if (
    transcriptionText.value &&
    confirm("האם אתה בטוח שברצונך למחוק את כל הטקסט?")
  ) {
    clearText();
  }
};

// Handle copy with feedback
const handleCopy = async () => {
  const success = await copyToClipboard();
  if (success) {
    copySuccess.value = true;
    setTimeout(() => {
      copySuccess.value = false;
    }, 2000);
  } else {
    alert("שגיאה בהעתקה לבד");
  }
};

// Handle export
const handleExport = async (format) => {
  showExportMenu.value = false;
  if (!transcriptionText.value) {
    alert("אין טקסט לייצוא");
    return;
  }

  const timestamp = new Date().toISOString().slice(0, 10);
  const filename = `תמלול-${timestamp}`;

  let success = false;
  switch (format) {
    case "txt":
      success = exportTranscription.exportAsText(
        transcriptionText.value,
        filename
      );
      break;
    case "pdf":
      success = await exportTranscription.exportAsPDF(
        transcriptionText.value,
        filename,
        "תמלול בעברית"
      );
      break;
    case "doc":
      success = exportTranscription.exportAsDOCX(
        transcriptionText.value,
        filename,
        "תמלול בעברית"
      );
      break;
  }

  if (success) {
    copySuccess.value = true;
    setTimeout(() => {
      copySuccess.value = false;
    }, 2000);
  } else if (exportTranscription.exportError.value) {
    alert(exportTranscription.exportError.value);
  }
};

// Handle file export
const handleFileExport = async (format) => {
  showFileExportMenu.value = false;
  if (!fileTranscription.transcriptionResult.value) {
    alert("אין טקסט לייצוא");
    return;
  }

  const timestamp = new Date().toISOString().slice(0, 10);
  const filename = `תמלול-קובץ-${timestamp}`;

  let success = false;
  switch (format) {
    case "txt":
      success = exportTranscription.exportAsText(
        fileTranscription.transcriptionResult.value,
        filename
      );
      break;
    case "pdf":
      success = await exportTranscription.exportAsPDF(
        fileTranscription.transcriptionResult.value,
        filename,
        "תמלול קובץ שמע"
      );
      break;
    case "doc":
      success = exportTranscription.exportAsDOCX(
        fileTranscription.transcriptionResult.value,
        filename,
        "תמלול קובץ שמע"
      );
      break;
  }

  if (!success && exportTranscription.exportError.value) {
    alert(exportTranscription.exportError.value);
  }
};

// Close export menus when clicking outside
const handleClickOutside = (event) => {
  if (!event.target.closest(".export-dropdown")) {
    showExportMenu.value = false;
    showFileExportMenu.value = false;
  }
};

// Add click outside listener
onMounted(() => {
  document.addEventListener("click", handleClickOutside);
});

// Check file transcription support on mount
onMounted(() => {
  fileTranscription.checkSupport();
});

// File transcription handlers
const handleFileSelect = (event) => {
  const file = event.target.files?.[0];
  if (file) {
    fileTranscription.selectedFile = file;
  }
};

const handleFileDrop = (event) => {
  isDragging.value = false;
  const file = event.dataTransfer.files?.[0];
  if (file) {
    handleFileSelect({ target: { files: [file] } });
  }
};

const handleStartFileTranscription = async () => {
  if (!fileTranscription.selectedFile) {
    alert("אנא בחר קובץ שמע תחילה");
    return;
  }

  await fileTranscription.transcribeFile(
    fileTranscription.selectedFile,
    selectedTranscriptionType.value
  );
};

// Watch for mode changes - stop everything when switching modes
watch(transcriptionMode, (newMode) => {
  if (newMode === "regular") {
    stopListening();
    if (isTrainingMode.value) {
      handleEndTraining();
    }
    fileTranscription.stopProcessing();
  } else if (newMode === "file") {
    stopListening();
    if (isTrainingMode.value) {
      handleEndTraining();
    }
    stopAudioAnalysis();
  } else if (newMode === "training") {
    // Don't auto-start listening in training mode
    // Stop audio analysis if was running
    fileTranscription.stopProcessing();
    if (!isTrainingMode.value) {
      stopAudioAnalysis();
    }
  }
});

// Training handlers
const handleSelectTrainingText = (textId) => {
  selectTrainingText(textId);
};

const handleStartTraining = async () => {
  if (!selectedTrainingText.value) {
    alert("אנא בחר טקסט אימון לפני תחילת האימון");
    return;
  }

  // Initialize audio analysis for metrics
  const audioInitialized = await initializeAudioAnalysis();
  if (!audioInitialized) {
    console.warn(
      "Could not initialize audio analysis, continuing without metrics"
    );
  }

  startTrainingSession(selectedTrainingText.value.id);
  hasComparedThisSession.value = false;
  lastComparisonResult.value = null;
  if (!isListening.value) {
    startListening();
  }
  originalTranscription.value = transcriptionText.value || "";
};

const handleEndTraining = () => {
  // Perform final comparison if there's transcription text
  if (transcriptionText.value && selectedTrainingText.value) {
    performAutomaticComparison(transcriptionText.value);
  }

  endTrainingSession();
  stopListening();
  stopAudioAnalysis();
  originalTranscription.value = "";
  resetMetrics();
};

const handleResetTraining = () => {
  if (confirm("האם אתה בטוח שברצונך לאפס את כל נתוני האימון?")) {
    resetTraining();
    stopAudioAnalysis();
    resetMetrics();
    originalTranscription.value = "";
    lastComparisonResult.value = null;
    clearText();
    selectedTrainingText.value = null;
  }
};

// Perform automatic comparison between transcription and target text
const performAutomaticComparison = (transcribedText) => {
  if (!selectedTrainingText.value || !transcribedText) return;

  const targetText = selectedTrainingText.value.text;
  const targetPace = selectedTrainingText.value.targetPace;
  const targetVolume = selectedTrainingText.value.targetVolume;

  const actualPace = speechPace.value;
  const actualVolume = averageVolume.value || currentVolume.value;

  // Calculate text accuracy
  const accuracy = calculateTextAccuracy(transcribedText, targetText);

  // Calculate metadata differences
  const paceDiff = actualPace - targetPace;
  const volumeDiff = actualVolume - targetVolume;

  // Generate recommendations
  const recommendations = generateRecommendations(
    accuracy,
    paceDiff,
    volumeDiff
  );

  // Store comparison result
  lastComparisonResult.value = {
    textAccuracy: accuracy.overall,
    wordAccuracy: accuracy.word,
    characterAccuracy: accuracy.character,
    actualPace,
    targetPace,
    paceDiff,
    actualVolume,
    targetVolume,
    volumeDiff,
    recommendations,
    transcribedText,
    targetText,
  };

  // Add feedback to training system with metadata
  addTranscriptionFeedback(
    transcribedText,
    targetText, // Use target as "corrected" for comparison
    {
      confidence: accuracy.overall,
      duration: listeningTime.value,
      wordCount: transcribedText.split(/\s+/).filter((w) => w.length > 0)
        .length,
      pace: actualPace,
      targetPace,
      volume: actualVolume,
      targetVolume,
      accuracy: accuracy.overall,
    }
  );
};

// Calculate text accuracy between transcribed and target
const calculateTextAccuracy = (transcribed, target) => {
  if (!transcribed && !target)
    return { overall: 1.0, word: 1.0, character: 1.0 };
  if (!transcribed || !target)
    return { overall: 0.0, word: 0.0, character: 0.0 };

  const transcribedWords = transcribed
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
  const targetWords = target
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);

  if (targetWords.length === 0)
    return { overall: 0.0, word: 0.0, character: 0.0 };

  // Word-level accuracy
  let correctWords = 0;
  const maxLength = Math.max(transcribedWords.length, targetWords.length);

  for (let i = 0; i < maxLength; i++) {
    if (i < transcribedWords.length && i < targetWords.length) {
      if (transcribedWords[i] === targetWords[i]) {
        correctWords++;
      }
    }
  }
  const wordAccuracy = correctWords / maxLength;

  // Character-level accuracy (simplified)
  const transcribedChars = transcribed.replace(/\s+/g, "");
  const targetChars = target.replace(/\s+/g, "");
  let correctChars = 0;
  const minLen = Math.min(transcribedChars.length, targetChars.length);
  for (let i = 0; i < minLen; i++) {
    if (transcribedChars[i] === targetChars[i]) {
      correctChars++;
    }
  }
  const characterAccuracy =
    targetChars.length > 0
      ? correctChars / Math.max(transcribedChars.length, targetChars.length)
      : 0;

  return {
    overall: (wordAccuracy + characterAccuracy) / 2,
    word: wordAccuracy,
    character: characterAccuracy,
  };
};

// Generate recommendations based on comparison
const generateRecommendations = (accuracy, paceDiff, volumeDiff) => {
  const recommendations = [];

  if (accuracy.overall < 0.7) {
    recommendations.push(
      "דיוק הטקסט נמוך - נסה לדבר יותר ברור ולשמור על קצב קבוע"
    );
  }

  if (Math.abs(paceDiff) > 20) {
    if (paceDiff > 0) {
      recommendations.push(
        `הקצב מהיר מדי (${Math.round(
          paceDiff
        )} מילים/דקה מעל היעד) - נסה לדבר יותר לאט`
      );
    } else {
      recommendations.push(
        `הקצב איטי מדי (${Math.round(
          Math.abs(paceDiff)
        )} מילים/דקה מתחת ליעד) - נסה לדבר יותר מהר`
      );
    }
  }

  if (Math.abs(volumeDiff) > 15) {
    if (volumeDiff > 0) {
      recommendations.push(
        `העוצמה גבוהה מדי (${Math.round(
          volumeDiff
        )}% מעל היעד) - נסה לדבר יותר בשקט`
      );
    } else {
      recommendations.push(
        `העוצמה נמוכה מדי (${Math.round(
          Math.abs(volumeDiff)
        )}% מתחת ליעד) - נסה לדבר יותר חזק`
      );
    }
  }

  if (recommendations.length === 0) {
    recommendations.push("ביצוע מעולה! כל המדדים קרובים ליעדים");
  }

  return recommendations;
};

// Helper functions for styling
const getAccuracyClass = (accuracy) => {
  if (accuracy >= 0.9) return "accuracy-excellent";
  if (accuracy >= 0.7) return "accuracy-good";
  if (accuracy >= 0.5) return "accuracy-fair";
  return "accuracy-poor";
};

const getPaceClass = (paceDiff) => {
  if (Math.abs(paceDiff) <= 10) return "pace-good";
  if (Math.abs(paceDiff) <= 20) return "pace-fair";
  return "pace-poor";
};

const getVolumeClass = (volumeDiff) => {
  if (Math.abs(volumeDiff) <= 10) return "volume-good";
  if (Math.abs(volumeDiff) <= 15) return "volume-fair";
  return "volume-poor";
};

// Cleanup on unmount
onUnmounted(() => {
  stopListening();
  stopAudioAnalysis();
  fileTranscription.stopProcessing();
  document.removeEventListener("click", handleClickOutside);
});
</script>

<style scoped>
/* ===== Container ===== */
.transcription-container {
  position: relative;
  width: 100%;
  max-width: 950px;
  margin: 0 auto;
}

/* ===== Card ===== */
.transcription-card {
  background: var(--gradient-glass-premium);
  border: 1.5px solid var(--glass-border-premium);
  border-radius: var(--radius-2xl);
  padding: var(--spacing-3xl);
  box-shadow: var(--shadow-floating), var(--shadow-colored-premium),
    inset 0 1px 0 rgba(255, 255, 255, 0.8),
    inset 0 -1px 0 rgba(255, 255, 255, 0.3);
  backdrop-filter: var(--glass-blur-premium);
  -webkit-backdrop-filter: var(--glass-blur-premium);
  position: relative;
  z-index: var(--z-elevated);
  transition: all var(--transition-smooth);
  overflow: hidden;
}

.transcription-card::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: var(--gradient-rainbow);
  background-size: 200% 100%;
  opacity: 0.6;
  animation: gradient-animate 3s ease infinite;
  z-index: 1;
}

.transcription-card:hover {
  transform: translateY(-6px) scale(1.01);
  box-shadow: var(--shadow-3xl), var(--shadow-glow-premium),
    inset 0 1px 0 rgba(255, 255, 255, 0.9),
    inset 0 -1px 0 rgba(255, 255, 255, 0.4);
  border-color: var(--glass-border-premium);
}

.transcription-card:hover::before {
  opacity: 1;
  height: 3px;
}

.transcription-card::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.4),
    transparent
  );
  z-index: 1;
}

.transcription-card::after {
  content: "🐾 🐾";
  position: absolute;
  bottom: var(--spacing-md);
  left: var(--spacing-md);
  font-size: var(--font-size-xl);
  opacity: 0.08;
  pointer-events: none;
  z-index: 0;
  letter-spacing: var(--spacing-sm);
}

/* ===== Header ===== */
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-xl);
  flex-wrap: wrap;
  gap: var(--spacing-lg);
  padding-bottom: var(--spacing-lg);
  border-bottom: 2px solid rgba(255, 255, 255, 0.1);
  position: relative;
}

.card-header::after {
  content: "🐾";
  position: absolute;
  bottom: -12px;
  right: 50%;
  transform: translateX(50%);
  font-size: var(--font-size-lg);
  background: var(--glass-bg-light);
  padding: 0 var(--spacing-sm);
  opacity: 0.4;
}

.card-title {
  font-size: var(--font-size-4xl);
  font-weight: var(--font-weight-bold);
  background: linear-gradient(
    135deg,
    var(--color-gray-900) 0%,
    var(--color-primary-700) 100%
  );
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 0;
  letter-spacing: var(--letter-spacing-tight);
  line-height: var(--line-height-tight);
  position: relative;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.1));
}

.card-title::after {
  content: " 🐾";
  font-size: var(--font-size-2xl);
  opacity: 0.5;
  margin-right: var(--spacing-sm);
}

/* ===== Mode Selector ===== */
.mode-selector {
  display: flex;
  gap: var(--spacing-md);
  margin-bottom: var(--spacing-xl);
  padding: var(--spacing-sm);
  background: var(--glass-bg-medium);
  backdrop-filter: var(--glass-blur-small);
  border-radius: var(--radius-lg);
  border: 1px solid var(--glass-border-light);
}

.mode-btn {
  flex: 1;
  padding: var(--spacing-md) var(--spacing-lg);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  border: 1.5px solid var(--glass-border-light);
  border-radius: var(--radius-lg);
  cursor: pointer;
  transition: all var(--transition-smooth);
  background: rgba(255, 255, 255, 0.3);
  color: var(--color-gray-700);
  font-family: var(--font-family-base);
  position: relative;
  overflow: hidden;
}

.mode-btn::before {
  content: "";
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.4),
    transparent
  );
  transition: left var(--transition-slow);
}

.mode-btn:hover {
  background: rgba(255, 255, 255, 0.5);
  color: var(--color-gray-900);
  border-color: var(--glass-border-medium);
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.mode-btn:hover::before {
  left: 100%;
}

.mode-btn.active {
  background: var(--gradient-primary);
  color: var(--color-white);
  border-color: var(--color-primary-500);
  box-shadow: var(--shadow-glow-primary), var(--shadow-md);
  position: relative;
  transform: translateY(-2px);
}

.mode-btn.active::before {
  content: "🐾";
  position: absolute;
  left: var(--spacing-sm);
  font-size: var(--font-size-sm);
  opacity: 0.6;
}

/* ===== Status Indicator ===== */
.status-indicator {
  padding: var(--spacing-sm) var(--spacing-lg);
  border-radius: var(--radius-full);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  background: var(--glass-bg-medium);
  color: var(--color-white);
  backdrop-filter: var(--glass-blur-small);
  border: 1px solid var(--glass-border-light);
  box-shadow: var(--shadow-sm);
  transition: all var(--transition-base);
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
}

.status-indicator.active {
  background: linear-gradient(
    135deg,
    rgba(239, 68, 68, 0.25) 0%,
    rgba(239, 68, 68, 0.15) 100%
  );
  color: var(--color-error);
  border-color: rgba(239, 68, 68, 0.4);
  box-shadow: var(--shadow-glow-secondary), var(--shadow-sm);
  animation: pulse 2s ease-in-out infinite;
}

.status-indicator.error {
  background: linear-gradient(
    135deg,
    rgba(239, 68, 68, 0.25) 0%,
    rgba(239, 68, 68, 0.15) 100%
  );
  color: var(--color-error);
  border-color: rgba(239, 68, 68, 0.4);
}

/* ===== Controls ===== */
.controls {
  display: flex;
  gap: var(--spacing-md);
  margin-bottom: var(--spacing-xl);
  flex-wrap: wrap;
}

.control-btn {
  flex: 1;
  min-width: 160px;
  padding: var(--spacing-lg) var(--spacing-xl);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  border: none;
  border-radius: var(--radius-xl);
  cursor: pointer;
  transition: all var(--transition-smooth);
  color: var(--color-white);
  box-shadow: var(--shadow-lg);
  position: relative;
  overflow: hidden;
  letter-spacing: var(--letter-spacing-wide);
  font-family: var(--font-family-base);
}

.control-btn::before {
  content: "";
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.3),
    transparent
  );
  transition: left var(--transition-slow);
}

.control-btn:hover::before {
  left: 100%;
}

.control-btn:hover:not(:disabled) {
  transform: translateY(-4px) scale(1.02);
  box-shadow: var(--shadow-xl);
}

.control-btn:active:not(:disabled) {
  transform: translateY(-1px) scale(0.98);
  transition: all var(--transition-fast);
}

.control-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none !important;
}

.control-btn--primary {
  background: var(--gradient-primary);
  box-shadow: var(--shadow-glow-primary), var(--shadow-lg);
  color: var(--color-white);
  position: relative;
  background-size: 200% 200%;
  animation: gradient-animate 4s ease infinite;
}

.control-btn--primary::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.3) 0%,
    transparent 50%,
    rgba(255, 255, 255, 0.3) 100%
  );
  background-size: 200% 100%;
  opacity: 0;
  transition: opacity var(--transition-smooth);
  border-radius: inherit;
}

.control-btn--primary:hover::before {
  opacity: 1;
  animation: shimmer-premium 1.5s ease infinite;
}

.control-btn--primary::after {
  content: "🐾";
  position: absolute;
  left: var(--spacing-md);
  font-size: var(--font-size-base);
  opacity: 0.7;
}

.control-btn--primary:hover:not(:disabled) {
  box-shadow: var(--shadow-glow-primary), var(--shadow-lg);
}

.control-btn--listening {
  background: var(--gradient-secondary);
  box-shadow: var(--shadow-glow-secondary), var(--shadow-lg);
  animation: pulse 2s ease-in-out infinite,
    glow-pulse-premium 3s ease-in-out infinite;
  color: var(--color-white);
  background-size: 200% 200%;
  position: relative;
}

.control-btn--listening::after {
  content: "";
  position: absolute;
  inset: -2px;
  border-radius: inherit;
  background: var(--gradient-rainbow);
  background-size: 200% 200%;
  opacity: 0.5;
  z-index: -1;
  animation: gradient-animate 3s ease infinite, pulse 2s ease-in-out infinite;
  filter: blur(8px);
}

.control-btn--listening:hover:not(:disabled) {
  box-shadow: var(--shadow-glow-secondary), var(--shadow-lg);
}

.control-btn--secondary {
  background: linear-gradient(
    135deg,
    var(--color-secondary-400) 0%,
    var(--color-secondary-500) 100%
  );
  box-shadow: var(--shadow-glow-secondary), var(--shadow-md);
  color: var(--color-white);
  position: relative;
}

.control-btn--secondary::after {
  content: "🐾";
  position: absolute;
  left: var(--spacing-md);
  font-size: var(--font-size-base);
  opacity: 0.7;
}

.control-btn--secondary:hover:not(:disabled) {
  box-shadow: var(--shadow-glow-accent), var(--shadow-lg);
}

/* ===== Error Message ===== */
.error-message {
  background: linear-gradient(
    135deg,
    var(--color-error-light) 0%,
    rgba(239, 68, 68, 0.1) 100%
  );
  border: 2px solid rgba(239, 68, 68, 0.3);
  border-radius: var(--radius-lg);
  padding: var(--spacing-lg);
  margin-bottom: var(--spacing-xl);
  color: var(--color-error);
  text-align: center;
  backdrop-filter: var(--glass-blur-small);
  box-shadow: var(--shadow-sm);
  font-size: var(--font-size-base);
  line-height: var(--line-height-relaxed);
}

/* ===== Transcription Area ===== */
.transcription-area {
  margin-bottom: var(--spacing-xl);
}

.transcription-text {
  width: 100%;
  min-height: 320px;
  padding: var(--spacing-xl);
  font-size: var(--font-size-xl);
  line-height: var(--line-height-loose);
  border: 1.5px solid var(--glass-border-premium);
  border-radius: var(--radius-xl);
  resize: vertical;
  font-family: var(--font-family-base);
  direction: rtl;
  background: var(--gradient-glass-premium);
  backdrop-filter: var(--glass-blur-premium);
  color: var(--color-gray-800);
  transition: all var(--transition-smooth);
  box-shadow: var(--shadow-inner-premium), 0 1px 0 rgba(255, 255, 255, 0.6),
    inset 0 -1px 0 rgba(255, 255, 255, 0.3);
  position: relative;
}

.transcription-text::placeholder {
  color: var(--color-gray-400);
  opacity: 0.7;
}

.transcription-text:focus {
  outline: none;
  border-color: var(--color-primary-400);
  background: var(--glass-bg-premium);
  box-shadow: 0 0 0 4px rgba(139, 92, 246, 0.15), var(--shadow-inner-premium),
    var(--shadow-colored), 0 1px 0 rgba(255, 255, 255, 0.7),
    inset 0 -1px 0 rgba(255, 255, 255, 0.4);
  transform: translateY(-2px);
}

/* ===== Statistics ===== */
.stats {
  display: flex;
  justify-content: space-around;
  gap: var(--spacing-lg);
  padding: var(--spacing-lg);
  background: var(--gradient-glass-premium);
  backdrop-filter: var(--glass-blur-premium);
  border-radius: var(--radius-xl);
  border: 1.5px solid var(--glass-border-premium);
  flex-wrap: wrap;
  box-shadow: var(--shadow-floating), inset 0 1px 0 rgba(255, 255, 255, 0.4),
    inset 0 -1px 0 rgba(255, 255, 255, 0.2), var(--shadow-sm);
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm);
  transition: transform var(--transition-base);
  position: relative;
}

.stat-item::before {
  content: "🐾";
  position: absolute;
  top: -8px;
  font-size: var(--font-size-xs);
  opacity: 0.3;
}

.stat-item:hover {
  transform: translateY(-3px);
}

.stat-item:hover::before {
  opacity: 0.6;
  transform: scale(1.2);
}

.stat-label {
  font-size: var(--font-size-sm);
  color: var(--color-gray-600);
  font-weight: var(--font-weight-medium);
  text-transform: uppercase;
  letter-spacing: var(--letter-spacing-wider);
}

.stat-value {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  background: var(--gradient-text-premium);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  background-size: 200% 200%;
  animation: gradient-animate 4s ease infinite;
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  filter: drop-shadow(0 4px 8px rgba(139, 92, 246, 0.25))
    drop-shadow(0 2px 4px rgba(14, 165, 233, 0.2))
    drop-shadow(0 0 20px rgba(236, 72, 153, 0.15));
}

.cat-emoji-small {
  font-size: var(--font-size-xl);
  animation: bounce 2s ease-in-out infinite;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
}

/* ===== Clickable Cat ===== */
.clickable-cat {
  position: fixed;
  bottom: var(--spacing-2xl);
  left: var(--spacing-2xl);
  font-size: var(--font-size-5xl);
  cursor: pointer;
  z-index: var(--z-tooltip);
  animation: float 4s ease-in-out infinite;
  transition: all var(--transition-bounce);
  user-select: none;
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.3));
  background: none;
  border: none;
  padding: 0;
  line-height: 1;
}

.clickable-cat:hover {
  transform: scale(1.25) rotate(15deg);
  filter: drop-shadow(0 8px 16px rgba(0, 0, 0, 0.4));
}

.clickable-cat:active {
  transform: scale(0.95) rotate(-15deg);
  transition: transform var(--transition-fast);
}

.clickable-cat:focus-visible {
  outline: 2px solid var(--color-primary-500);
  outline-offset: 4px;
  border-radius: var(--radius-md);
}

/* ===== Random Cats ===== */
.random-cat {
  position: fixed;
  font-size: var(--font-size-4xl);
  pointer-events: none;
  z-index: var(--z-overlay);
  animation: float-in 0.6s cubic-bezier(0.34, 1.56, 0.64, 1),
    float-out 2.5s ease-in 0.6s;
  opacity: 0;
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.3));
}

@keyframes float-in {
  from {
    opacity: 0;
    transform: translateY(30px) scale(0.3) rotate(-20deg);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1) rotate(0deg);
  }
}

@keyframes float-out {
  0% {
    opacity: 1;
    transform: translateY(0) scale(1) rotate(0deg);
  }
  100% {
    opacity: 0;
    transform: translateY(-60px) scale(0.6) rotate(20deg);
  }
}

/* ===== Training Mode - Minimalist & Professional ===== */
.training-section {
  margin-bottom: var(--spacing-xl);
  padding: var(--spacing-lg);
  background: var(--glass-bg-light);
  backdrop-filter: var(--glass-blur-small);
  border-radius: var(--radius-xl);
  border: 1px solid var(--glass-border-light);
  box-shadow: var(--shadow-sm);
}

/* Training Status Bar */
.training-status-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-md);
  padding-bottom: var(--spacing-md);
  border-bottom: 1px solid var(--glass-border-light);
  gap: var(--spacing-md);
  flex-wrap: wrap;
}

.training-status-info {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  flex: 1;
}

.training-title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-gray-800);
  margin: 0;
}

.training-status-indicator {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-size: var(--font-size-sm);
  color: var(--color-gray-600);
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-gray-400);
  transition: all var(--transition-base);
}

.status-dot.active {
  background: var(--color-success);
  box-shadow: 0 0 8px rgba(34, 197, 94, 0.5);
  animation: pulse 2s ease-in-out infinite;
}

.status-text {
  font-weight: var(--font-weight-medium);
}

.training-status-controls {
  display: flex;
  gap: var(--spacing-sm);
  align-items: center;
}

.training-btn-primary,
.training-btn-secondary,
.training-btn-reset {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-sm) var(--spacing-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-base);
  font-family: var(--font-family-base);
  white-space: nowrap;
}

.training-btn-primary {
  background: var(--gradient-primary);
  color: var(--color-white);
  box-shadow: var(--shadow-sm);
}

.training-btn-primary:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}

.training-btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.training-btn-secondary {
  background: var(--gradient-secondary);
  color: var(--color-white);
  box-shadow: var(--shadow-sm);
}

.training-btn-secondary:hover {
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}

.training-btn-reset {
  background: var(--glass-bg-medium);
  color: var(--color-gray-700);
  border: 1px solid var(--glass-border-light);
  padding: var(--spacing-sm);
}

.training-btn-reset:hover {
  background: var(--glass-bg-hover);
  border-color: var(--glass-border-medium);
}

.btn-icon {
  font-size: var(--font-size-base);
  line-height: 1;
}

.btn-text {
  font-size: var(--font-size-sm);
}

/* Quick Stats */
.training-quick-stats {
  display: flex;
  gap: var(--spacing-md);
  margin-bottom: var(--spacing-md);
  padding: var(--spacing-sm);
  background: var(--glass-bg-medium);
  border-radius: var(--radius-md);
  border: 1px solid var(--glass-border-light);
  flex-wrap: wrap;
}

.quick-stat {
  flex: 1;
  min-width: 80px;
  text-align: center;
  padding: var(--spacing-xs);
}

.quick-stat-value {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-gray-800);
  line-height: 1.2;
}

.quick-stat-value.positive {
  color: var(--color-success);
}

.quick-stat-value.negative {
  color: var(--color-error);
}

.quick-stat-label {
  font-size: var(--font-size-xs);
  color: var(--color-gray-600);
  margin-top: var(--spacing-xs);
  font-weight: var(--font-weight-medium);
}

/* Text Selection Compact */
.training-text-selection-compact {
  margin-bottom: var(--spacing-md);
}

.text-selection-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-sm);
}

.text-selection-title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-800);
  margin: 0;
}

.help-toggle {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--glass-bg-medium);
  border: 1px solid var(--glass-border-light);
  border-radius: var(--radius-full);
  cursor: pointer;
  font-size: var(--font-size-sm);
  color: var(--color-gray-600);
  transition: all var(--transition-base);
  font-family: var(--font-family-base);
}

.help-toggle:hover {
  background: var(--glass-bg-hover);
  border-color: var(--glass-border-medium);
  color: var(--color-gray-800);
}

.instructions-compact {
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--glass-bg-medium);
  border-radius: var(--radius-md);
  margin-bottom: var(--spacing-sm);
  font-size: var(--font-size-sm);
  color: var(--color-gray-700);
  line-height: var(--line-height-relaxed);
  animation: slideDown 0.2s ease-out;
}

.training-texts-compact {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: var(--spacing-sm);
}

.text-option-btn {
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--glass-bg-light);
  border: 1.5px solid var(--glass-border-light);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-base);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  text-align: right;
  font-family: var(--font-family-base);
}

.text-option-btn:hover {
  background: var(--glass-bg-hover);
  border-color: var(--glass-border-medium);
  transform: translateY(-1px);
  box-shadow: var(--shadow-sm);
}

.text-option-btn.selected {
  background: var(--gradient-primary-soft);
  border-color: var(--color-primary-500);
  box-shadow: 0 0 0 2px rgba(139, 92, 246, 0.2);
}

.text-option-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-800);
}

.text-option-focus {
  font-size: var(--font-size-xs);
  color: var(--color-gray-600);
}

/* Active Training View */
.training-active-view {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.training-metrics-compact {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  background: var(--glass-bg-medium);
  border-radius: var(--radius-md);
  border: 1px solid var(--glass-border-light);
}

.metric-compact {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.metric-label {
  font-size: var(--font-size-xs);
  color: var(--color-gray-600);
  font-weight: var(--font-weight-medium);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.metric-value {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-gray-800);
}

.metric-bar {
  width: 100%;
  height: 6px;
  background: var(--glass-bg-light);
  border-radius: var(--radius-full);
  overflow: hidden;
  border: 1px solid var(--glass-border-light);
}

.metric-bar-fill {
  height: 100%;
  transition: width 0.2s ease-out, background-color 0.3s ease;
  border-radius: var(--radius-full);
}

.metric-target-compact {
  font-size: var(--font-size-xs);
  color: var(--color-gray-500);
  margin-top: var(--spacing-xs);
}

.selected-text-compact {
  padding: var(--spacing-md);
  background: var(--glass-bg-light);
  border-radius: var(--radius-md);
  border: 1px solid var(--glass-border-light);
}

.text-compact-header {
  margin-bottom: var(--spacing-sm);
}

.text-compact-badge {
  display: inline-block;
  padding: var(--spacing-xs) var(--spacing-sm);
  background: var(--color-primary-500);
  color: var(--color-white);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
}

.text-compact-content {
  font-size: var(--font-size-base);
  line-height: var(--line-height-relaxed);
  color: var(--color-gray-800);
  direction: rtl;
  text-align: right;
}

.text-compact-content p {
  margin: 0;
}

/* Feedback Area Compact */
.feedback-area-compact {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  padding: var(--spacing-md);
  background: var(--glass-bg-light);
  border-radius: var(--radius-md);
  border: 1px solid var(--glass-border-light);
}

.feedback-compact-section {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.feedback-label-compact {
  font-size: var(--font-size-xs);
  color: var(--color-gray-600);
  font-weight: var(--font-weight-semibold);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.feedback-text-display {
  padding: var(--spacing-sm);
  background: var(--glass-bg-medium);
  border-radius: var(--radius-sm);
  border: 1px solid var(--glass-border-light);
  font-size: var(--font-size-sm);
  color: var(--color-gray-700);
  direction: rtl;
  text-align: right;
  min-height: 60px;
  line-height: var(--line-height-relaxed);
}

.feedback-textarea-compact {
  padding: var(--spacing-sm);
  font-size: var(--font-size-sm);
  line-height: var(--line-height-relaxed);
  border: 1.5px solid var(--glass-border-light);
  border-radius: var(--radius-sm);
  resize: vertical;
  font-family: var(--font-family-base);
  direction: rtl;
  background: var(--glass-bg-light);
  color: var(--color-gray-800);
  transition: all var(--transition-base);
}

.feedback-textarea-compact:focus {
  outline: none;
  border-color: var(--color-primary-500);
  box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.1);
}

.feedback-actions-compact {
  display: flex;
  gap: var(--spacing-sm);
  margin-top: var(--spacing-xs);
}

.feedback-btn-primary,
.feedback-btn-secondary {
  flex: 1;
  padding: var(--spacing-sm) var(--spacing-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-base);
  font-family: var(--font-family-base);
}

.feedback-btn-primary {
  background: var(--gradient-primary);
  color: var(--color-white);
  box-shadow: var(--shadow-sm);
}

.feedback-btn-primary:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}

.feedback-btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.feedback-btn-secondary {
  background: var(--glass-bg-medium);
  color: var(--color-gray-700);
  border: 1px solid var(--glass-border-light);
}

.feedback-btn-secondary:hover {
  background: var(--glass-bg-hover);
  border-color: var(--glass-border-medium);
}

/* Comparison Results Compact */
.comparison-results-compact {
  margin-top: var(--spacing-md);
  padding: var(--spacing-md);
  background: var(--glass-bg-light);
  border-radius: var(--radius-md);
  border: 1px solid var(--glass-border-light);
  box-shadow: var(--shadow-sm);
}

.comparison-header {
  margin-bottom: var(--spacing-md);
  padding-bottom: var(--spacing-sm);
  border-bottom: 1px solid var(--glass-border-light);
}

.comparison-title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-gray-800);
  margin: 0;
}

.comparison-metrics {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-md);
}

.comparison-metric {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--spacing-sm);
  background: var(--glass-bg-medium);
  border-radius: var(--radius-sm);
  border: 1px solid var(--glass-border-light);
}

.metric-label-compact {
  font-size: var(--font-size-xs);
  color: var(--color-gray-600);
  font-weight: var(--font-weight-medium);
}

.metric-value-compact {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-800);
}

.metric-value-compact.accuracy-excellent,
.metric-value-compact.pace-good,
.metric-value-compact.volume-good {
  color: var(--color-success);
}

.metric-value-compact.accuracy-good,
.metric-value-compact.pace-fair,
.metric-value-compact.volume-fair {
  color: var(--color-info);
}

.metric-value-compact.accuracy-fair {
  color: var(--color-warning);
}

.metric-value-compact.accuracy-poor,
.metric-value-compact.pace-poor,
.metric-value-compact.volume-poor {
  color: var(--color-error);
}

.recommendations {
  margin-top: var(--spacing-md);
  padding-top: var(--spacing-md);
  border-top: 1px solid var(--glass-border-light);
}

.recommendations-header {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-800);
  margin-bottom: var(--spacing-sm);
}

.recommendations-list {
  margin: 0;
  padding-right: var(--spacing-md);
  list-style: none;
}

.recommendations-list li {
  font-size: var(--font-size-xs);
  color: var(--color-gray-700);
  line-height: var(--line-height-relaxed);
  margin-bottom: var(--spacing-xs);
  padding-right: var(--spacing-sm);
  position: relative;
}

.recommendations-list li::before {
  content: "→";
  position: absolute;
  right: 0;
  color: var(--color-primary-500);
}

/* Common Errors Compact */
.common-errors-compact {
  margin-top: var(--spacing-md);
  padding: var(--spacing-md);
  background: var(--glass-bg-medium);
  border-radius: var(--radius-md);
  border: 1px solid var(--glass-border-light);
}

.errors-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  margin-bottom: var(--spacing-sm);
}

.errors-title-compact {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-800);
}

.errors-count {
  font-size: var(--font-size-xs);
  color: var(--color-gray-500);
}

.errors-list-compact {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.error-item-compact {
  padding: var(--spacing-xs) var(--spacing-sm);
  background: var(--glass-bg-light);
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-size: var(--font-size-xs);
  flex-wrap: wrap;
}

.error-wrong-compact {
  color: var(--color-error);
  font-weight: var(--font-weight-semibold);
}

.error-arrow-compact {
  color: var(--color-gray-400);
  font-size: var(--font-size-xs);
}

.error-correct-compact {
  color: var(--color-success);
  font-weight: var(--font-weight-semibold);
}

/* ===== File Transcription Section ===== */
.file-transcription-section {
  margin-bottom: var(--spacing-xl);
  padding: var(--spacing-lg);
  background: var(--glass-bg-light);
  backdrop-filter: var(--glass-blur-small);
  border-radius: var(--radius-xl);
  border: 1px solid var(--glass-border-light);
  box-shadow: var(--shadow-sm);
}

.file-upload-area {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
}

.file-upload-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: var(--spacing-md);
  border-bottom: 1px solid var(--glass-border-light);
}

.section-title {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-gray-800);
  margin: 0;
}

.processing-status {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-size: var(--font-size-sm);
  color: var(--color-gray-600);
}

.file-input-wrapper {
  position: relative;
}

.file-input {
  position: absolute;
  opacity: 0;
  width: 0;
  height: 0;
  overflow: hidden;
}

.file-drop-zone {
  border: 2px dashed var(--glass-border-medium);
  border-radius: var(--radius-xl);
  padding: var(--spacing-3xl);
  text-align: center;
  cursor: pointer;
  transition: all var(--transition-smooth);
  background: var(--glass-bg-light);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-md);
}

.file-drop-zone:hover {
  border-color: var(--color-primary-500);
  background: var(--glass-bg-hover);
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.file-drop-zone.dragging {
  border-color: var(--color-primary-500);
  background: var(--gradient-primary-soft);
  box-shadow: var(--shadow-glow-primary);
}

.drop-zone-icon {
  font-size: var(--font-size-5xl);
  opacity: 0.7;
}

.drop-zone-text {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-700);
}

.drop-zone-hint {
  font-size: var(--font-size-sm);
  color: var(--color-gray-500);
}

.selected-file-display {
  padding: var(--spacing-lg);
  background: var(--glass-bg-medium);
  border-radius: var(--radius-lg);
  border: 1px solid var(--glass-border-light);
}

.file-info {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
}

.file-icon {
  font-size: var(--font-size-3xl);
}

.file-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.file-name {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-800);
}

.file-size {
  font-size: var(--font-size-sm);
  color: var(--color-gray-600);
}

.remove-file-btn {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--glass-bg-hover);
  border: 1px solid var(--glass-border-light);
  border-radius: var(--radius-full);
  cursor: pointer;
  font-size: var(--font-size-lg);
  color: var(--color-gray-600);
  transition: all var(--transition-base);
}

.remove-file-btn:hover:not(:disabled) {
  background: var(--color-error-light);
  border-color: var(--color-error);
  color: var(--color-error);
  transform: scale(1.1);
}

.remove-file-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.transcription-type-selector {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.type-selector-label {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-800);
}

.type-buttons {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: var(--spacing-md);
}

.type-btn {
  padding: var(--spacing-md);
  background: var(--glass-bg-light);
  border: 2px solid var(--glass-border-light);
  border-radius: var(--radius-lg);
  cursor: pointer;
  transition: all var(--transition-smooth);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-xs);
  font-family: var(--font-family-base);
}

.type-btn:hover:not(:disabled) {
  border-color: var(--color-primary-400);
  background: var(--glass-bg-hover);
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.type-btn.active {
  background: var(--gradient-primary-soft);
  border-color: var(--color-primary-500);
  box-shadow: 0 0 0 2px rgba(139, 92, 246, 0.2);
}

.type-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.type-icon {
  font-size: var(--font-size-2xl);
}

.type-name {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-800);
}

.type-desc {
  font-size: var(--font-size-xs);
  color: var(--color-gray-600);
}

.progress-section {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.progress-bar {
  width: 100%;
  height: 8px;
  background: var(--glass-bg-medium);
  border-radius: var(--radius-full);
  overflow: hidden;
  border: 1px solid var(--glass-border-light);
}

.progress-fill {
  height: 100%;
  background: var(--gradient-primary);
  transition: width 0.3s ease;
  border-radius: var(--radius-full);
  animation: pulse 2s ease-in-out infinite;
}

.progress-text {
  font-size: var(--font-size-sm);
  color: var(--color-gray-600);
  text-align: center;
  font-weight: var(--font-weight-medium);
}

.file-controls {
  display: flex;
  gap: var(--spacing-md);
  justify-content: center;
}

.file-transcription-result {
  margin-top: var(--spacing-lg);
  padding: var(--spacing-lg);
  background: var(--glass-bg-light);
  border-radius: var(--radius-lg);
  border: 1px solid var(--glass-border-light);
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-md);
  padding-bottom: var(--spacing-sm);
  border-bottom: 1px solid var(--glass-border-light);
  flex-wrap: wrap;
  gap: var(--spacing-md);
}

.result-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  flex-wrap: wrap;
}

.result-header h4 {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-gray-800);
  margin: 0;
}

.result-stats {
  display: flex;
  gap: var(--spacing-md);
  font-size: var(--font-size-sm);
  color: var(--color-gray-600);
}

.file-transcription-text {
  min-height: 200px;
  max-height: 500px;
}

/* ===== Export Dropdown ===== */
.export-dropdown {
  position: relative;
}

.export-btn {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  position: relative;
}

.dropdown-arrow {
  font-size: var(--font-size-xs);
  transition: transform var(--transition-base);
}

.export-btn:hover .dropdown-arrow,
.export-dropdown:has(.export-menu:not([style*="display: none"]))
  .dropdown-arrow {
  transform: rotate(180deg);
}

.export-menu {
  position: absolute;
  top: calc(100% + var(--spacing-xs));
  left: 0;
  background: var(--glass-bg-premium);
  backdrop-filter: var(--glass-blur-premium);
  border: 1px solid var(--glass-border-premium);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  z-index: var(--z-dropdown);
  min-width: 200px;
  padding: var(--spacing-xs);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.export-menu-item {
  padding: var(--spacing-sm) var(--spacing-md);
  background: transparent;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-gray-700);
  text-align: right;
  transition: all var(--transition-base);
  font-family: var(--font-family-base);
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.export-menu-item:hover:not(:disabled) {
  background: var(--glass-bg-hover);
  color: var(--color-gray-900);
  transform: translateX(-2px);
}

.export-menu-item:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.export-btn-small {
  padding: var(--spacing-xs) var(--spacing-sm);
  background: var(--glass-bg-medium);
  border: 1px solid var(--glass-border-light);
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-gray-700);
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  transition: all var(--transition-base);
  font-family: var(--font-family-base);
}

.export-btn-small:hover {
  background: var(--glass-bg-hover);
  border-color: var(--glass-border-medium);
}

/* ===== Responsive Design ===== */
@media (max-width: 768px) {
  .transcription-card {
    padding: var(--spacing-xl);
    border-radius: var(--radius-xl);
  }

  .card-header {
    margin-bottom: var(--spacing-lg);
    padding-bottom: var(--spacing-md);
  }

  .card-title {
    font-size: var(--font-size-3xl);
  }

  .control-btn {
    min-width: 100%;
    padding: var(--spacing-md) var(--spacing-lg);
    font-size: var(--font-size-base);
  }

  .transcription-text {
    min-height: 240px;
    font-size: var(--font-size-lg);
    padding: var(--spacing-lg);
  }

  .stats {
    flex-direction: column;
    gap: var(--spacing-md);
    padding: var(--spacing-md);
  }

  .stat-value {
    font-size: var(--font-size-2xl);
  }

  .clickable-cat {
    font-size: var(--font-size-4xl);
    bottom: var(--spacing-lg);
    left: var(--spacing-lg);
  }

  .mode-selector {
    flex-direction: column;
    gap: var(--spacing-sm);
  }

  .training-texts-compact {
    grid-template-columns: 1fr;
  }

  .training-metrics-compact {
    grid-template-columns: 1fr;
  }

  .type-buttons {
    grid-template-columns: 1fr;
  }

  .file-drop-zone {
    padding: var(--spacing-xl);
  }

  .drop-zone-icon {
    font-size: var(--font-size-4xl);
  }
}

@media (max-width: 480px) {
  .transcription-card {
    padding: var(--spacing-lg);
    border-radius: var(--radius-lg);
  }

  .card-title {
    font-size: var(--font-size-2xl);
  }

  .status-indicator {
    padding: var(--spacing-xs) var(--spacing-md);
    font-size: var(--font-size-sm);
  }
}

@keyframes gradient-animate {
  0% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
  100% {
    background-position: 0% 50%;
  }
}

@keyframes shimmer-premium {
  0% {
    background-position: -200% center;
    opacity: 0.8;
  }
  50% {
    opacity: 1;
  }
  100% {
    background-position: 200% center;
    opacity: 0.8;
  }
}

@keyframes glow-pulse-premium {
  0%,
  100% {
    box-shadow: 0 0 20px rgba(139, 92, 246, 0.4),
      0 0 40px rgba(14, 165, 233, 0.3), 0 0 60px rgba(236, 72, 153, 0.2);
  }
  50% {
    box-shadow: 0 0 30px rgba(139, 92, 246, 0.6),
      0 0 60px rgba(14, 165, 233, 0.5), 0 0 90px rgba(236, 72, 153, 0.4);
  }
}
</style>
