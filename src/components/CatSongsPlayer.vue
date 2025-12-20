<template>
  <div class="cat-songs-player-wrapper">
    <!-- Audio Element - Always in DOM to keep playing when minimized -->
    <audio
      v-if="currentSong"
      ref="audioRef"
      :key="currentSong.id"
      :src="`/songs/${currentSong.fileName}`"
      @ended="() => handleAudioEnded(audioRef)"
      @play="handleAudioPlay"
      @pause="handleAudioPause"
      @error="handleAudioError"
      @timeupdate="handleTimeUpdate"
      @loadedmetadata="handleLoadedMetadata"
      style="display: none;"
    ></audio>

    <!-- Minimized Player (always visible) -->
    <div 
      class="cat-songs-player-minimized"
      :class="{ 'expanded': isExpanded, 'playing': isPlaying }"
      @click="toggleExpand"
    >
      <div class="minimized-content">
        <div class="minimized-icon">🎵</div>
        <div class="minimized-info" v-if="currentSong">
          <div class="minimized-title">{{ currentSong.title }}</div>
          <div class="minimized-artist">{{ currentSong.artist }}</div>
        </div>
        <div class="minimized-info" v-else>
          <div class="minimized-title">נגן שירי חתולים</div>
          <div class="minimized-artist">לחץ לפתיחה</div>
        </div>
        <div class="minimized-controls" @click.stop>
          <button 
            @click.stop="handleTogglePlayPause" 
            class="minimized-play-btn"
            :aria-label="isPlaying ? 'עצור' : 'נגן'"
          >
            {{ isPlaying ? '⏸️' : '▶️' }}
          </button>
        </div>
        <button 
          @click.stop="toggleExpand" 
          class="minimized-expand-btn"
          :aria-label="isExpanded ? 'צמצם' : 'הרחב'"
        >
          {{ isExpanded ? '▼' : '▲' }}
        </button>
      </div>
    </div>

    <!-- Expanded Player -->
    <transition name="player-expand">
      <div v-if="isExpanded" class="cat-songs-player-expanded">
        <div class="player-header">
          <h3 class="player-title">
            <span class="title-icon">🐱</span>
            נגן שירי חתולים
          </h3>
          <button 
            @click="handleClose" 
            class="close-btn"
            aria-label="סגור"
          >
            ✕
          </button>
        </div>

        <!-- Admin Mode Check -->
        <div v-if="!isAdminMode" class="admin-section">
          <button 
            @click="showAdminInput = !showAdminInput" 
            class="admin-toggle-btn"
          >
            🔐 מנהל
          </button>
          <transition name="admin-input">
            <div v-if="showAdminInput" class="admin-input-section">
              <input
                v-model="adminCodeInput"
                @keydown.enter="handleAdminCode"
                type="text"
                placeholder="הזן קוד מנהל"
                class="admin-code-input"
                dir="rtl"
              />
              <button @click="handleAdminCode" class="admin-submit-btn">
                אישור
              </button>
            </div>
          </transition>
        </div>

        <!-- Admin Mode Active -->
        <div v-if="isAdminMode" class="admin-mode-banner">
          <span>🔐 מצב מנהל פעיל</span>
          <button @click="exitAdminMode" class="exit-admin-btn">יציאה</button>
        </div>

        <!-- Add Song Form (Admin Only) -->
        <transition name="form-slide">
          <div v-if="isAdminMode && showAddSongForm && !editingSongId" class="add-song-form">
            <h4 class="form-title">הוסף שיר חדש</h4>
            
            <!-- File Upload Section -->
            <div class="form-group file-upload-group">
              <label>בחר קובץ שיר</label>
              <div class="file-upload-wrapper">
                <input
                  ref="fileInputRef"
                  type="file"
                  accept="audio/*"
                  @change="handleFileSelect"
                  class="file-input"
                  id="song-file-input"
                />
                <label for="song-file-input" class="file-upload-btn">
                  <span class="file-upload-icon">📁</span>
                  <span>{{ selectedFile ? selectedFile.name : 'בחר קובץ שיר...' }}</span>
                </label>
                <div v-if="isExtractingMetadata" class="extracting-indicator">
                  <span class="spinner"></span>
                  <span>מחלץ נתונים מהקובץ...</span>
                </div>
              </div>
            </div>

            <!-- Artwork Preview -->
            <div v-if="extractedArtwork" class="form-group artwork-preview-group">
              <label>עטיפת האלבום</label>
              <div class="artwork-preview">
                <img :src="extractedArtwork" alt="Album Artwork" />
              </div>
            </div>

            <!-- Auto-filled Form Fields -->
            <div class="form-group">
              <label>שם השיר</label>
              <input v-model="newSong.title" type="text" placeholder="שם השיר" dir="rtl" />
            </div>
            <div class="form-group">
              <label>אמן</label>
              <input v-model="newSong.artist" type="text" placeholder="שם האמן" dir="rtl" />
            </div>
            <div class="form-group">
              <label>שם קובץ (מ-public/songs/)</label>
              <input v-model="newSong.fileName" type="text" placeholder="song.mp3" dir="ltr" />
              <small class="form-hint">השם יוצע אוטומטית מהקובץ שנבחר</small>
            </div>
            <div class="form-group">
              <label>אימוג'י</label>
              <input v-model="newSong.emoji" type="text" placeholder="🐱" maxlength="2" />
            </div>
            <div class="form-group">
              <label>תיאור (אופציונלי)</label>
              <textarea v-model="newSong.description" placeholder="תיאור השיר" dir="rtl" rows="2"></textarea>
            </div>
            <div class="form-actions">
              <button @click="handleAddSong" class="submit-btn" :disabled="!newSong.fileName">הוסף שיר</button>
              <button @click="cancelAddSong" class="cancel-btn">ביטול</button>
            </div>
          </div>
        </transition>

        <!-- Edit Song Form (Admin Only) -->
        <transition name="form-slide">
          <div v-if="isAdminMode && editingSongId" class="add-song-form">
            <h4 class="form-title">ערוך שיר</h4>
            <div class="form-group">
              <label>שם השיר</label>
              <input v-model="editingSong.title" type="text" placeholder="שם השיר" dir="rtl" />
            </div>
            <div class="form-group">
              <label>אמן</label>
              <input v-model="editingSong.artist" type="text" placeholder="שם האמן" dir="rtl" />
            </div>
            <div class="form-group">
              <label>שם קובץ (מ-public/songs/)</label>
              <input v-model="editingSong.fileName" type="text" placeholder="song.mp3" dir="ltr" />
            </div>
            <div class="form-group">
              <label>אימוג'י</label>
              <input v-model="editingSong.emoji" type="text" placeholder="🐱" maxlength="2" />
            </div>
            <div class="form-group">
              <label>תיאור (אופציונלי)</label>
              <textarea v-model="editingSong.description" placeholder="תיאור השיר" dir="rtl" rows="2"></textarea>
            </div>
            <div class="form-actions">
              <button @click="handleUpdateSong" class="submit-btn">שמור שינויים</button>
              <button @click="cancelEditSong" class="cancel-btn">ביטול</button>
            </div>
          </div>
        </transition>

        <!-- Add Song Button (Admin Only) -->
        <div v-if="isAdminMode && !showAddSongForm && !editingSongId" class="admin-actions">
          <button @click="showAddSongForm = true" class="add-song-btn">
            ➕ הוסף שיר חדש
          </button>
        </div>

        <!-- Audio Player -->
        <div v-if="currentSong" class="audio-player-section">
          <div class="current-song-display">
            <!-- Artwork Display - Large and Prominent -->
            <div class="song-artwork-container">
              <div v-if="currentSong.artwork" class="song-artwork">
                <img :src="currentSong.artwork" :alt="`${currentSong.title} artwork`" />
                <div class="artwork-overlay"></div>
              </div>
              <div v-else class="song-artwork-placeholder">
                <span class="artwork-emoji">{{ currentSong.emoji }}</span>
              </div>
            </div>
            
            <!-- Song Details - More Prominent -->
            <div class="song-details">
              <div class="song-title-large">{{ currentSong.title }}</div>
              <div class="song-artist-large">{{ currentSong.artist }}</div>
              <div v-if="currentSong.description" class="song-description">
                {{ currentSong.description }}
              </div>
              
              <!-- Additional Metadata - More Visible -->
              <div class="song-metadata">
                <div v-if="currentSong.fileName" class="metadata-item">
                  <svg class="metadata-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M14 2V8H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                  <span class="metadata-label">קובץ:</span>
                  <span class="metadata-value">{{ currentSong.fileName }}</span>
                </div>
                <div v-if="currentSong.createdAt" class="metadata-item">
                  <svg class="metadata-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/>
                    <path d="M12 6V12L16 14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                  </svg>
                  <span class="metadata-label">נוסף:</span>
                  <span class="metadata-value">{{ formatDate(currentSong.createdAt) }}</span>
                </div>
                <div v-if="duration > 0" class="metadata-item">
                  <svg class="metadata-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2Z" stroke="currentColor" stroke-width="2"/>
                    <path d="M12 6V12L16 14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                  </svg>
                  <span class="metadata-label">אורך:</span>
                  <span class="metadata-value">{{ formatTime(duration) }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Progress Bar -->
          <div class="progress-section">
            <div class="time-display">
              <span class="time-current">{{ formatTime(currentTime) }}</span>
              <span class="time-separator">/</span>
              <span class="time-total">{{ formatTime(duration) }}</span>
            </div>
            <div 
              class="progress-bar-wrapper"
              @mousedown="handleProgressMouseDown"
              @mousemove="handleProgressMouseMove"
              @mouseup="handleProgressMouseUp"
              @mouseleave="handleProgressMouseUp"
              @touchstart="handleProgressTouchStart"
              @touchmove="handleProgressTouchMove"
              @touchend="handleProgressTouchEnd"
            >
              <div class="progress-bar">
                <div 
                  class="progress-fill" 
                  :style="{ width: duration > 0 ? `${(currentTime / duration) * 100}%` : '0%' }"
                ></div>
                <div 
                  class="progress-handle"
                  :style="{ left: duration > 0 ? `${(currentTime / duration) * 100}%` : '0%' }"
                ></div>
              </div>
            </div>
          </div>

          <div class="player-controls">
            <button @click="handlePlayPrevious" class="control-btn control-btn-secondary" :disabled="songs.length === 0" title="שיר קודם">
              <svg class="control-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M6 6L6 18M18.5 12L6 18L18.5 12ZM18.5 12L6 6L18.5 12Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M11 6L11 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
            <button @click="handleTogglePlayPause" class="control-btn play-pause-btn" :disabled="songs.length === 0" :title="isPlaying ? 'עצור' : 'נגן'">
              <svg v-if="isPlaying" class="control-icon play-pause-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor"/>
                <rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor"/>
              </svg>
              <svg v-else class="control-icon play-pause-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M8 5V19L19 12L8 5Z" fill="currentColor"/>
              </svg>
            </button>
            <button @click="handlePlayNext" class="control-btn control-btn-secondary" :disabled="songs.length === 0" title="שיר הבא">
              <svg class="control-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M18 6L18 18M5.5 12L18 18L5.5 12ZM5.5 12L18 6L5.5 12Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M13 6L13 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
            <button @click="handleStop" class="control-btn control-btn-secondary" :disabled="!isPlaying" title="עצור">
              <svg class="control-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>
              </svg>
            </button>
          </div>
        </div>

        <!-- Songs List -->
        <div class="songs-list-section">
          <h4 class="songs-list-title">רשימת שירים ({{ songs.length }})</h4>
          <div v-if="songs.length === 0" class="no-songs">
            <div class="no-songs-icon">🐾</div>
            <p>אין שירים עדיין</p>
            <p v-if="!isAdminMode" class="no-songs-hint">הזן קוד מנהל "מיאו" כדי להוסיף שירים</p>
          </div>
          <div v-else class="songs-list">
            <div
              v-for="(song, index) in songs"
              :key="song.id"
              class="song-item"
              :class="{ 'active': currentSongIndex === index, 'playing': isPlaying && currentSongIndex === index }"
              @click="handlePlaySong(index)"
            >
              <div class="song-item-emoji">{{ song.emoji }}</div>
              <div class="song-item-info">
                <div class="song-item-title">{{ song.title }}</div>
                <div class="song-item-artist">{{ song.artist }}</div>
              </div>
              <div class="song-item-actions" @click.stop>
                <button 
                  v-if="isAdminMode"
                  @click="handleEditSong(song)" 
                  class="edit-song-btn"
                  aria-label="ערוך שיר"
                  title="ערוך שיר"
                >
                  ✏️
                </button>
                <button 
                  v-if="isAdminMode"
                  @click="removeSong(song.id)" 
                  class="remove-song-btn"
                  aria-label="מחק שיר"
                  title="מחק שיר"
                >
                  🗑️
                </button>
                <div v-if="currentSongIndex === index && isPlaying" class="playing-indicator">
                  <span class="playing-dot"></span>
                  <span class="playing-dot"></span>
                  <span class="playing-dot"></span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue';
import { useCatSongs } from '../composables/useCatSongs';
// jsmediatags is a CommonJS module - resolved via Vite alias
import jsmediatags from 'jsmediatags';

const {
  songs,
  currentSong,
  currentSongIndex,
  isPlaying,
  isAdminMode,
  adminCodeInput,
  showAddSongForm,
  editingSongId,
  checkAdminCode,
  addSong,
  updateSong,
  removeSong,
  playSong,
  playNext,
  playPrevious,
  togglePlayPause,
  stop,
  handleAudioEnded,
  handleAudioPlay,
  handleAudioPause,
  exitAdminMode,
} = useCatSongs();

const isExpanded = ref(false);
const showAdminInput = ref(false);
const audioRef = ref(null);
const fileInputRef = ref(null);
const selectedFile = ref(null);
const isExtractingMetadata = ref(false);
const extractedArtwork = ref(null);
const currentTime = ref(0);
const duration = ref(0);
const isDragging = ref(false);
const newSong = ref({
  title: '',
  artist: '',
  fileName: '',
  emoji: '🐱',
  description: '',
});
const editingSong = ref({
  title: '',
  artist: '',
  fileName: '',
  emoji: '🐱',
  description: '',
});

const toggleExpand = () => {
  // Don't stop music when toggling expand/minimize
  isExpanded.value = !isExpanded.value;
};

const handleClose = () => {
  // Only close the player, don't stop music
  isExpanded.value = false;
};

const handleAdminCode = () => {
  if (checkAdminCode()) {
    showAdminInput.value = false;
  } else {
    alert('קוד שגוי! הקוד הנכון הוא "מיאו" 🐱');
    adminCodeInput.value = '';
  }
};

const handleAddSong = () => {
  if (!newSong.value.fileName) {
    alert('אנא בחר קובץ שיר או הזן שם קובץ');
    return;
  }

  // Show instruction about copying the file
  if (selectedFile.value) {
    const fileName = newSong.value.fileName;
    alert(`✅ השיר נוסף למאגר!\n\n📋 חשוב: העתק את הקובץ "${selectedFile.value.name}" לתיקייה:\npublic/songs/${fileName}\n\nהשיר יופיע בנגן לאחר העתקת הקובץ.`);
  }

  addSong({
    title: newSong.value.title || 'שיר חתול ללא שם',
    artist: newSong.value.artist || 'חתול אנונימי',
    fileName: newSong.value.fileName,
    emoji: newSong.value.emoji || '🐱',
    description: newSong.value.description || '',
    artwork: extractedArtwork.value || null,
  });

  // Reset form
  selectedFile.value = null;
  extractedArtwork.value = null;
  isExtractingMetadata.value = false;
  if (fileInputRef.value) {
    fileInputRef.value.value = '';
  }
  newSong.value = {
    title: '',
    artist: '',
    fileName: '',
    emoji: '🐱',
    description: '',
  };
  showAddSongForm.value = false;
};

const handleFileSelect = async (event) => {
  const file = event.target.files[0];
  if (!file) return;

  selectedFile.value = file;
  isExtractingMetadata.value = true;
  extractedArtwork.value = null;

  // Generate filename from the selected file
  const sanitizedFileName = file.name
    .replace(/[^a-zA-Z0-9.-]/g, '_')
    .toLowerCase();
  newSong.value.fileName = sanitizedFileName;

  try {
    // Extract metadata using jsmediatags
    jsmediatags.read(file, {
      onSuccess: (tag) => {
        // Extract title
        if (tag.tags.title) {
          newSong.value.title = tag.tags.title;
        }

        // Extract artist
        if (tag.tags.artist) {
          newSong.value.artist = tag.tags.artist;
        }

        // Extract album (can be used as description)
        if (tag.tags.album && !newSong.value.description) {
          newSong.value.description = tag.tags.album;
        }

        // Extract artwork
        if (tag.tags.picture) {
          const picture = tag.tags.picture;
          const base64String = btoa(
            String.fromCharCode(...picture.data)
          );
          const mimeType = picture.format || 'image/jpeg';
          extractedArtwork.value = `data:${mimeType};base64,${base64String}`;
        }

        isExtractingMetadata.value = false;
      },
      onError: (error) => {
        console.warn('Error reading metadata:', error);
        // If metadata extraction fails, use filename as fallback
        const fileNameWithoutExt = file.name.replace(/\.[^/.]+$/, '');
        if (!newSong.value.title) {
          newSong.value.title = fileNameWithoutExt;
        }
        isExtractingMetadata.value = false;
      }
    });
  } catch (error) {
    console.error('Error processing file:', error);
    isExtractingMetadata.value = false;
  }
};

const cancelAddSong = () => {
  showAddSongForm.value = false;
  selectedFile.value = null;
  extractedArtwork.value = null;
  isExtractingMetadata.value = false;
  if (fileInputRef.value) {
    fileInputRef.value.value = '';
  }
  newSong.value = {
    title: '',
    artist: '',
    fileName: '',
    emoji: '🐱',
    description: '',
  };
};

const handleEditSong = (song) => {
  editingSongId.value = song.id;
  editingSong.value = {
    title: song.title || '',
    artist: song.artist || '',
    fileName: song.fileName || '',
    emoji: song.emoji || '🐱',
    description: song.description || '',
  };
  showAddSongForm.value = false;
};

const handleUpdateSong = () => {
  if (!editingSong.value.fileName) {
    alert('אנא הזן שם קובץ');
    return;
  }

  updateSong(editingSongId.value, {
    title: editingSong.value.title || 'שיר חתול ללא שם',
    artist: editingSong.value.artist || 'חתול אנונימי',
    fileName: editingSong.value.fileName,
    emoji: editingSong.value.emoji || '🐱',
    description: editingSong.value.description || '',
  });

  // Reset form
  editingSongId.value = null;
  editingSong.value = {
    title: '',
    artist: '',
    fileName: '',
    emoji: '🐱',
    description: '',
  };
};

const cancelEditSong = () => {
  editingSongId.value = null;
  editingSong.value = {
    title: '',
    artist: '',
    fileName: '',
    emoji: '🐱',
    description: '',
  };
};

const handleAudioError = (event) => {
  console.error('Audio error:', event);
  alert('שגיאה בטעינת השיר. אנא ודא שהקובץ קיים בתיקיית public/songs/');
  isPlaying.value = false;
};

// Wrapper functions to pass audioRef
const handlePlaySong = (index) => {
  playSong(index, audioRef.value);
};

const handlePlayNext = () => {
  playNext(audioRef.value);
};

const handlePlayPrevious = () => {
  playPrevious(audioRef.value);
};

const handleTogglePlayPause = () => {
  togglePlayPause(audioRef.value);
};

const handleStop = () => {
  stop(audioRef.value);
};

// Time formatting
const formatTime = (seconds) => {
  if (!isFinite(seconds) || isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// Date formatting
const formatDate = (dateString) => {
  if (!dateString) return '';
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('he-IL', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch (error) {
    return '';
  }
};

// Audio event handlers
const handleTimeUpdate = () => {
  if (audioRef.value && !isDragging.value) {
    currentTime.value = audioRef.value.currentTime;
  }
};

const handleLoadedMetadata = () => {
  if (audioRef.value) {
    duration.value = audioRef.value.duration;
  }
};

// Progress bar handlers
const handleProgressMouseDown = (e) => {
  if (!audioRef.value || !duration.value) return;
  isDragging.value = true;
  updateProgress(e);
};

const handleProgressMouseMove = (e) => {
  if (isDragging.value) {
    updateProgress(e);
  }
};

const handleProgressMouseUp = () => {
  if (isDragging.value && audioRef.value) {
    audioRef.value.currentTime = currentTime.value;
    isDragging.value = false;
  }
};

const updateProgress = (e) => {
  if (!audioRef.value || !duration.value) return;
  const progressBar = e.currentTarget.querySelector('.progress-bar');
  if (!progressBar) return;
  const rect = progressBar.getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const percent = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  currentTime.value = percent * duration.value;
};

// Touch handlers for mobile
const handleProgressTouchStart = (e) => {
  if (!audioRef.value || !duration.value) return;
  isDragging.value = true;
  updateProgress(e);
  e.preventDefault();
};

const handleProgressTouchMove = (e) => {
  if (isDragging.value) {
    updateProgress(e);
    e.preventDefault();
  }
};

const handleProgressTouchEnd = () => {
  if (isDragging.value && audioRef.value) {
    audioRef.value.currentTime = currentTime.value;
    isDragging.value = false;
  }
};

// Watch for song changes to update audio
watch(currentSong, (newSong, oldSong) => {
  if (newSong && newSong.id !== oldSong?.id) {
    currentTime.value = 0;
    duration.value = 0;
    if (audioRef.value) {
      audioRef.value.load();
    }
  }
});
</script>

<style scoped>
.cat-songs-player-wrapper {
  position: fixed;
  bottom: var(--spacing-lg);
  left: var(--spacing-lg);
  z-index: var(--z-tooltip);
  max-width: 420px;
  width: calc(100vw - var(--spacing-xl) * 2);
  font-family: var(--font-family-base);
}

/* Minimized Player */
.cat-songs-player-minimized {
  background: var(--glass-bg-premium);
  backdrop-filter: var(--glass-blur-premium);
  -webkit-backdrop-filter: var(--glass-blur-premium);
  border: 1px solid var(--glass-border-light);
  border-radius: var(--radius-lg);
  padding: var(--spacing-sm) var(--spacing-md);
  box-shadow: var(--shadow-md);
  cursor: pointer;
  transition: all var(--transition-smooth);
  position: relative;
  overflow: hidden;
}

.cat-songs-player-minimized::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: var(--gradient-rainbow);
  background-size: 200% 100%;
  opacity: 0;
  transition: opacity var(--transition-base);
  animation: gradient-animate 3s ease infinite;
}

.cat-songs-player-minimized.playing::before {
  opacity: 1;
}

.cat-songs-player-minimized:hover {
  transform: translateY(-1px);
  box-shadow: var(--shadow-lg);
  border-color: var(--glass-border-medium);
}

.minimized-content {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  position: relative;
}

.minimized-icon {
  font-size: var(--font-size-xl);
  flex-shrink: 0;
}

.minimized-info {
  flex: 1;
  min-width: 0;
}

.minimized-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-800);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.3;
}

.minimized-artist {
  font-size: var(--font-size-xs);
  color: var(--color-gray-600);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.3;
}

.minimized-controls {
  display: flex;
  gap: var(--spacing-xs);
}

.minimized-play-btn {
  background: var(--gradient-primary);
  border: none;
  border-radius: var(--radius-full);
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: var(--font-size-base);
  transition: all var(--transition-base);
  box-shadow: var(--shadow-sm);
  flex-shrink: 0;
}

.minimized-play-btn:hover {
  transform: scale(1.05);
  box-shadow: var(--shadow-md);
}

.minimized-play-btn:active {
  transform: scale(0.98);
}

.minimized-expand-btn {
  background: transparent;
  border: none;
  color: var(--color-gray-500);
  cursor: pointer;
  font-size: var(--font-size-xs);
  padding: var(--spacing-xs);
  transition: all var(--transition-base);
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
}

.minimized-expand-btn:hover {
  color: var(--color-gray-700);
  background: var(--glass-bg-medium);
}

/* Expanded Player */
.cat-songs-player-expanded {
  background: var(--glass-bg-premium);
  backdrop-filter: var(--glass-blur-premium);
  -webkit-backdrop-filter: var(--glass-blur-premium);
  border: 1px solid var(--glass-border-light);
  border-radius: var(--radius-xl);
  padding: var(--spacing-lg);
  box-shadow: var(--shadow-xl);
  max-height: 80vh;
  overflow-y: auto;
  margin-top: var(--spacing-sm);
}

.cat-songs-player-expanded::-webkit-scrollbar {
  width: 6px;
}

.cat-songs-player-expanded::-webkit-scrollbar-track {
  background: transparent;
}

.cat-songs-player-expanded::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.1);
  border-radius: var(--radius-full);
}

.player-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-md);
  padding-bottom: var(--spacing-sm);
  border-bottom: 1px solid var(--glass-border-light);
}

.player-title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-800);
  margin: 0;
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
}

.title-icon {
  font-size: var(--font-size-lg);
}

.close-btn {
  background: transparent;
  border: none;
  font-size: var(--font-size-lg);
  color: var(--color-gray-500);
  cursor: pointer;
  padding: var(--spacing-xs);
  border-radius: var(--radius-sm);
  transition: all var(--transition-base);
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

.close-btn:hover {
  background: var(--glass-bg-medium);
  color: var(--color-gray-700);
}

/* Admin Section */
.admin-section {
  margin-bottom: var(--spacing-md);
}

.admin-toggle-btn {
  width: 100%;
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--glass-bg-medium);
  border: 1px solid var(--glass-border-light);
  border-radius: var(--radius-md);
  color: var(--color-gray-700);
  cursor: pointer;
  font-size: var(--font-size-sm);
  transition: all var(--transition-base);
}

.admin-toggle-btn:hover {
  background: var(--glass-bg-light);
  border-color: var(--glass-border-medium);
}

.admin-input-section {
  display: flex;
  gap: var(--spacing-sm);
  margin-top: var(--spacing-sm);
}

.admin-code-input {
  flex: 1;
  padding: var(--spacing-sm) var(--spacing-md);
  border: 1.5px solid var(--glass-border-light);
  border-radius: var(--radius-md);
  background: var(--glass-bg-light);
  font-size: var(--font-size-sm);
  transition: all var(--transition-base);
}

.admin-code-input:focus {
  outline: none;
  border-color: var(--color-primary-500);
  box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.1);
}

.admin-submit-btn {
  padding: var(--spacing-sm) var(--spacing-lg);
  background: var(--gradient-primary);
  color: var(--color-white);
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  transition: all var(--transition-base);
  box-shadow: var(--shadow-sm);
}

.admin-submit-btn:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.admin-mode-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--spacing-sm) var(--spacing-md);
  background: linear-gradient(135deg, rgba(139, 92, 246, 0.2) 0%, rgba(236, 72, 153, 0.2) 100%);
  border: 1px solid var(--color-primary-400);
  border-radius: var(--radius-md);
  margin-bottom: var(--spacing-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-primary-700);
}

.exit-admin-btn {
  padding: var(--spacing-xs) var(--spacing-sm);
  background: var(--color-primary-500);
  color: var(--color-white);
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: var(--font-size-xs);
  transition: all var(--transition-base);
}

.exit-admin-btn:hover {
  background: var(--color-primary-600);
  transform: scale(1.05);
}

/* Add Song Form */
.add-song-form {
  background: var(--glass-bg-light);
  border: 1px solid var(--glass-border-light);
  border-radius: var(--radius-xl);
  padding: var(--spacing-lg);
  margin-bottom: var(--spacing-md);
}

.form-title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-gray-800);
  margin: 0 0 var(--spacing-md) 0;
}

.form-group {
  margin-bottom: var(--spacing-md);
}

.form-group label {
  display: block;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-700);
  margin-bottom: var(--spacing-xs);
  text-align: right;
}

.form-group input,
.form-group textarea {
  width: 100%;
  padding: var(--spacing-sm) var(--spacing-md);
  border: 1.5px solid var(--glass-border-light);
  border-radius: var(--radius-md);
  background: var(--glass-bg-medium);
  font-size: var(--font-size-sm);
  font-family: var(--font-family-base);
  transition: all var(--transition-base);
  box-sizing: border-box;
}

.form-group input:focus,
.form-group textarea:focus {
  outline: none;
  border-color: var(--color-primary-500);
  box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.1);
}

.form-hint {
  display: block;
  font-size: var(--font-size-xs);
  color: var(--color-gray-500);
  margin-top: var(--spacing-xs);
  font-style: italic;
}

/* File Upload Styles */
.file-upload-group {
  margin-bottom: var(--spacing-lg);
  padding-bottom: var(--spacing-md);
  border-bottom: 1px solid var(--glass-border-light);
}

.file-upload-wrapper {
  position: relative;
}

.file-input {
  position: absolute;
  width: 0;
  height: 0;
  opacity: 0;
  overflow: hidden;
  z-index: -1;
}

.file-upload-btn {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-md);
  background: var(--gradient-primary);
  color: var(--color-white);
  border: 2px dashed rgba(255, 255, 255, 0.3);
  border-radius: var(--radius-lg);
  cursor: pointer;
  transition: all var(--transition-base);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  text-align: center;
  justify-content: center;
  box-shadow: var(--shadow-md);
}

.file-upload-btn:hover {
  background: var(--gradient-accent);
  border-color: rgba(255, 255, 255, 0.5);
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
}

.file-upload-icon {
  font-size: var(--font-size-xl);
}

.extracting-indicator {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin-top: var(--spacing-sm);
  padding: var(--spacing-sm);
  background: rgba(139, 92, 246, 0.1);
  border-radius: var(--radius-md);
  font-size: var(--font-size-xs);
  color: var(--color-primary-700);
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid var(--color-primary-300);
  border-top-color: var(--color-primary-600);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* Artwork Preview */
.artwork-preview-group {
  text-align: center;
}

.artwork-preview {
  display: inline-block;
  max-width: 200px;
  max-height: 200px;
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-md);
  border: 2px solid var(--glass-border-light);
  background: var(--glass-bg-medium);
}

.artwork-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.form-actions {
  display: flex;
  gap: var(--spacing-sm);
  margin-top: var(--spacing-md);
}

.submit-btn,
.cancel-btn {
  flex: 1;
  padding: var(--spacing-sm) var(--spacing-md);
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  transition: all var(--transition-base);
}

.submit-btn {
  background: var(--gradient-primary);
  color: var(--color-white);
  box-shadow: var(--shadow-sm);
}

.submit-btn:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.cancel-btn {
  background: var(--glass-bg-medium);
  color: var(--color-gray-700);
  border: 1px solid var(--glass-border-light);
}

.cancel-btn:hover {
  background: var(--glass-bg-hover);
}

.admin-actions {
  margin-bottom: var(--spacing-md);
}

.add-song-btn {
  width: 100%;
  padding: var(--spacing-md);
  background: var(--gradient-accent);
  color: var(--color-white);
  border: none;
  border-radius: var(--radius-lg);
  cursor: pointer;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  transition: all var(--transition-base);
  box-shadow: var(--shadow-md);
}

.add-song-btn:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
}

/* Audio Player Section */
.audio-player-section {
  margin-bottom: var(--spacing-lg);
  padding: var(--spacing-lg);
  background: var(--glass-bg-light);
  border-radius: var(--radius-xl);
  border: 1px solid var(--glass-border-light);
  box-shadow: var(--shadow-sm);
}

.current-song-display {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
  margin-bottom: var(--spacing-lg);
}

/* Artwork Container - More Prominent */
.song-artwork-container {
  display: flex;
  justify-content: center;
  margin-bottom: var(--spacing-lg);
}

.song-artwork {
  width: 280px;
  height: 280px;
  border-radius: var(--radius-2xl);
  overflow: hidden;
  box-shadow: var(--shadow-2xl), 0 0 40px rgba(139, 92, 246, 0.2);
  background: var(--glass-bg-medium);
  position: relative;
  transition: transform var(--transition-smooth), box-shadow var(--transition-smooth);
}

.song-artwork:hover {
  transform: scale(1.02);
  box-shadow: var(--shadow-2xl), 0 0 60px rgba(139, 92, 246, 0.3);
}

.song-artwork img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.artwork-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(180deg, transparent 0%, rgba(0, 0, 0, 0.1) 100%);
  pointer-events: none;
}

.song-artwork-placeholder {
  width: 280px;
  height: 280px;
  border-radius: var(--radius-2xl);
  background: var(--gradient-primary-soft);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: var(--shadow-xl);
  border: 2px solid var(--glass-border-light);
  transition: transform var(--transition-smooth);
}

.song-artwork-placeholder:hover {
  transform: scale(1.02);
}

.artwork-emoji {
  font-size: 6rem;
  animation: float 3s ease-in-out infinite;
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.2));
}

.song-details {
  flex: 1;
  min-width: 0;
  text-align: center;
}

.song-title-large {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-gray-900);
  margin-bottom: var(--spacing-xs);
  line-height: var(--line-height-tight);
  background: var(--gradient-text-premium);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.song-artist-large {
  font-size: var(--font-size-lg);
  color: var(--color-gray-700);
  margin-bottom: var(--spacing-md);
  font-weight: var(--font-weight-semibold);
}

.song-description {
  font-size: var(--font-size-base);
  color: var(--color-gray-600);
  line-height: var(--line-height-relaxed);
  margin-bottom: var(--spacing-lg);
  padding: var(--spacing-md);
  background: var(--glass-bg-light);
  border-radius: var(--radius-lg);
  border: 1px solid var(--glass-border-light);
  text-align: right;
}

/* Metadata - More Visible */
.song-metadata {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  padding: var(--spacing-md);
  background: var(--glass-bg-light);
  border-radius: var(--radius-lg);
  border: 1px solid var(--glass-border-medium);
  font-size: var(--font-size-sm);
  box-shadow: var(--shadow-sm);
}

.metadata-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-xs) 0;
}

.metadata-item:not(:last-child) {
  border-bottom: 1px solid var(--glass-border-light);
  padding-bottom: var(--spacing-sm);
}

.metadata-icon {
  width: 18px;
  height: 18px;
  color: var(--color-primary-600);
  flex-shrink: 0;
}

.metadata-label {
  color: var(--color-gray-600);
  font-weight: var(--font-weight-semibold);
  flex-shrink: 0;
}

.metadata-value {
  color: var(--color-gray-800);
  font-family: var(--font-family-mono);
  direction: ltr;
  text-align: left;
  font-weight: var(--font-weight-medium);
  flex: 1;
  text-align: right;
}

.player-controls {
  display: flex;
  justify-content: center;
  gap: var(--spacing-md);
  align-items: center;
  margin-top: var(--spacing-lg);
  padding: var(--spacing-md);
  background: var(--glass-bg-light);
  border-radius: var(--radius-xl);
  border: 1px solid var(--glass-border-light);
}

.control-btn {
  background: var(--glass-bg-medium);
  border: 1px solid var(--glass-border-light);
  border-radius: var(--radius-full);
  width: 52px;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all var(--transition-smooth);
  box-shadow: var(--shadow-sm);
  position: relative;
  color: var(--color-gray-700);
}

.control-btn::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: var(--radius-full);
  background: var(--gradient-primary);
  opacity: 0;
  transition: opacity var(--transition-smooth);
  z-index: 0;
}

.control-btn:hover:not(:disabled)::before {
  opacity: 0.1;
}

.control-btn:hover:not(:disabled) {
  background: var(--glass-bg-hover);
  transform: translateY(-2px) scale(1.05);
  box-shadow: var(--shadow-md);
  border-color: var(--color-primary-300);
  color: var(--color-primary-700);
}

.control-btn:active:not(:disabled) {
  transform: translateY(0) scale(1);
}

.control-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
  transform: none;
}

.control-btn-secondary {
  width: 48px;
  height: 48px;
}

.control-icon {
  width: 24px;
  height: 24px;
  position: relative;
  z-index: 1;
  transition: transform var(--transition-base);
}

.control-btn:hover:not(:disabled) .control-icon {
  transform: scale(1.1);
}

.play-pause-btn {
  background: var(--gradient-primary);
  color: var(--color-white);
  width: 72px;
  height: 72px;
  box-shadow: var(--shadow-lg), 0 0 20px rgba(139, 92, 246, 0.3);
  border: 2px solid rgba(255, 255, 255, 0.3);
  position: relative;
  z-index: 1;
}

.play-pause-btn::before {
  background: rgba(255, 255, 255, 0.2);
}

.play-pause-btn:hover:not(:disabled) {
  box-shadow: var(--shadow-xl), 0 0 30px rgba(139, 92, 246, 0.5);
  transform: translateY(-3px) scale(1.1);
  border-color: rgba(255, 255, 255, 0.5);
}

.play-pause-btn:active:not(:disabled) {
  transform: translateY(-1px) scale(1.05);
}

.play-pause-icon {
  width: 32px;
  height: 32px;
}

/* Progress Section */
.progress-section {
  margin: var(--spacing-md) 0;
}

.time-display {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: var(--spacing-xs);
  font-size: var(--font-size-xs);
  color: var(--color-gray-600);
  margin-bottom: var(--spacing-xs);
  font-family: var(--font-family-mono);
}

.time-current {
  color: var(--color-primary-600);
  font-weight: var(--font-weight-semibold);
}

.time-separator {
  opacity: 0.4;
}

.time-total {
  opacity: 0.6;
}

.progress-bar-wrapper {
  cursor: pointer;
  padding: var(--spacing-xs) 0;
  user-select: none;
  touch-action: none;
  -webkit-tap-highlight-color: transparent;
}

.progress-bar {
  position: relative;
  width: 100%;
  height: 4px;
  background: var(--glass-bg-medium);
  border-radius: var(--radius-full);
  overflow: hidden;
}

.progress-fill {
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  background: var(--gradient-primary);
  border-radius: var(--radius-full);
  transition: width 0.1s linear;
}

.progress-handle {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 12px;
  height: 12px;
  background: var(--color-white);
  border: 2px solid var(--color-primary-500);
  border-radius: 50%;
  box-shadow: var(--shadow-sm);
  opacity: 0;
  transition: opacity var(--transition-base), transform var(--transition-base);
  pointer-events: none;
}

.progress-bar-wrapper:hover .progress-handle {
  opacity: 1;
  transform: translate(-50%, -50%) scale(1.1);
}

.progress-bar-wrapper:active .progress-handle {
  transform: translate(-50%, -50%) scale(1.2);
}

/* Songs List */
.songs-list-section {
  margin-top: var(--spacing-lg);
}

.songs-list-title {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-gray-800);
  margin: 0 0 var(--spacing-md) 0;
}

.no-songs {
  text-align: center;
  padding: var(--spacing-2xl);
  color: var(--color-gray-500);
}

.no-songs-icon {
  font-size: var(--font-size-5xl);
  margin-bottom: var(--spacing-md);
  opacity: 0.5;
}

.no-songs p {
  margin: var(--spacing-sm) 0;
  font-size: var(--font-size-sm);
}

.no-songs-hint {
  font-size: var(--font-size-xs);
  color: var(--color-gray-400);
}

.songs-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  max-height: 300px;
  overflow-y: auto;
}

.songs-list::-webkit-scrollbar {
  width: 4px;
}

.songs-list::-webkit-scrollbar-track {
  background: transparent;
}

.songs-list::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.1);
  border-radius: var(--radius-full);
}

.song-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--glass-bg-medium);
  border: 1px solid var(--glass-border-light);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-base);
  position: relative;
  overflow: hidden;
}

.song-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: var(--gradient-primary);
  opacity: 0;
  transition: opacity var(--transition-base);
  pointer-events: none;
}

.song-item:hover {
  background: var(--glass-bg-hover);
  transform: translateX(-2px);
  box-shadow: var(--shadow-xs);
  border-color: var(--glass-border-medium);
}

.song-item:hover::before {
  opacity: 0.05;
}

.song-item.active {
  background: var(--gradient-primary-soft);
  border-color: var(--color-primary-400);
  box-shadow: var(--shadow-xs);
}

.song-item.active::before {
  opacity: 0.1;
}

.song-item.playing {
  animation: pulse-soft 2s ease-in-out infinite;
}

.song-item.playing::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: var(--gradient-primary);
  animation: shimmer 2s linear infinite;
}

.song-item-emoji {
  font-size: var(--font-size-2xl);
  flex-shrink: 0;
}

.song-item-info {
  flex: 1;
  min-width: 0;
}

.song-item-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-800);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.song-item-artist {
  font-size: var(--font-size-xs);
  color: var(--color-gray-600);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.song-item-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

.edit-song-btn,
.remove-song-btn {
  background: transparent;
  border: none;
  font-size: var(--font-size-lg);
  cursor: pointer;
  padding: var(--spacing-xs);
  border-radius: var(--radius-sm);
  transition: all var(--transition-base);
  opacity: 0.6;
}

.edit-song-btn:hover {
  opacity: 1;
  transform: scale(1.2);
  color: var(--color-primary-600);
}

.remove-song-btn:hover {
  opacity: 1;
  transform: scale(1.2);
  color: var(--color-error);
}

.playing-indicator {
  display: flex;
  gap: 3px;
  align-items: center;
}

.playing-dot {
  width: 6px;
  height: 6px;
  background: var(--color-primary-500);
  border-radius: 50%;
  animation: pulse 1.4s ease-in-out infinite;
}

.playing-dot:nth-child(2) {
  animation-delay: 0.2s;
}

.playing-dot:nth-child(3) {
  animation-delay: 0.4s;
}

/* Transitions */
.player-expand-enter-active,
.player-expand-leave-active {
  transition: all var(--transition-smooth);
}

.player-expand-enter-from,
.player-expand-leave-to {
  opacity: 0;
  transform: translateY(20px) scale(0.95);
}

.admin-input-enter-active,
.admin-input-leave-active {
  transition: all var(--transition-base);
}

.admin-input-enter-from,
.admin-input-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

.form-slide-enter-active,
.form-slide-leave-active {
  transition: all var(--transition-smooth);
}

.form-slide-enter-from,
.form-slide-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}

/* Responsive */
@media (max-width: 768px) {
  .cat-songs-player-wrapper {
    left: var(--spacing-sm);
    right: var(--spacing-sm);
    bottom: var(--spacing-sm);
    max-width: none;
    width: auto;
  }

  .cat-songs-player-expanded {
    max-height: 75vh;
    padding: var(--spacing-lg);
  }

  .minimized-content {
    gap: var(--spacing-xs);
  }

  .minimized-icon {
    font-size: var(--font-size-xl);
  }

  .minimized-title {
    font-size: var(--font-size-xs);
  }

  .minimized-artist {
    font-size: 0.7rem;
  }

  .minimized-play-btn {
    width: 34px;
    height: 34px;
    font-size: var(--font-size-base);
  }

  .audio-player-section {
    padding: var(--spacing-md);
  }

  .player-controls {
    gap: var(--spacing-sm);
  }

  .control-btn {
    width: 44px;
    height: 44px;
    font-size: var(--font-size-base);
  }

  .play-pause-btn {
    width: 56px;
    height: 56px;
    font-size: var(--font-size-xl);
  }

  .song-artwork,
  .song-artwork-placeholder {
    width: 220px;
    height: 220px;
  }

  .artwork-emoji {
    font-size: 4.5rem;
  }

  .song-title-large {
    font-size: var(--font-size-xl);
  }

  .song-artist-large {
    font-size: var(--font-size-base);
  }
  
  .song-metadata {
    font-size: var(--font-size-xs);
    padding: var(--spacing-sm);
  }

  .metadata-icon {
    width: 16px;
    height: 16px;
  }

  .player-controls {
    gap: var(--spacing-sm);
    padding: var(--spacing-sm);
  }

  .control-btn {
    width: 44px;
    height: 44px;
  }

  .control-btn-secondary {
    width: 40px;
    height: 40px;
  }

  .play-pause-btn {
    width: 60px;
    height: 60px;
  }

  .control-icon {
    width: 20px;
    height: 20px;
  }

  .play-pause-icon {
    width: 28px;
    height: 28px;
  }
}
</style>
