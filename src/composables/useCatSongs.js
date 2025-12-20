import { ref, computed } from 'vue';

const ADMIN_CODE = 'מיאו';

// Load songs from localStorage
const loadSongs = () => {
  try {
    const stored = localStorage.getItem('catSongs');
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error('Error loading cat songs:', error);
  }
  return [];
};

// Save songs to localStorage
const saveSongs = (songs) => {
  try {
    localStorage.setItem('catSongs', JSON.stringify(songs));
  } catch (error) {
    console.error('Error saving cat songs:', error);
  }
};

export function useCatSongs() {
  const songs = ref(loadSongs());
  const currentSongIndex = ref(null);
  const isPlaying = ref(false);
  const isAdminMode = ref(false);
  const adminCodeInput = ref('');
  const showAddSongForm = ref(false);
  const editingSongId = ref(null);

  // Current song
  const currentSong = computed(() => {
    if (currentSongIndex.value === null || !songs.value[currentSongIndex.value]) {
      return null;
    }
    return songs.value[currentSongIndex.value];
  });

  // Check if admin code is correct
  const checkAdminCode = () => {
    if (adminCodeInput.value === ADMIN_CODE) {
      isAdminMode.value = true;
      adminCodeInput.value = '';
      return true;
    }
    return false;
  };

  // Add new song
  const addSong = (songData) => {
    const newSong = {
      id: Date.now().toString(),
      title: songData.title || 'שיר חתול ללא שם',
      artist: songData.artist || 'חתול אנונימי',
      fileName: songData.fileName,
      emoji: songData.emoji || '🐱',
      description: songData.description || '',
      createdAt: new Date().toISOString(),
    };

    // Add artwork if provided (but warn if too large for localStorage)
    if (songData.artwork) {
      // Only store artwork if it's not too large (limit to ~100KB base64)
      if (songData.artwork.length < 150000) {
        newSong.artwork = songData.artwork;
      } else {
        console.warn('Artwork too large to store in localStorage, skipping');
      }
    }

    songs.value.push(newSong);
    saveSongs(songs.value);
    return newSong;
  };

  // Update song
  const updateSong = (songId, songData) => {
    const index = songs.value.findIndex(s => s.id === songId);
    if (index !== -1) {
      songs.value[index] = {
        ...songs.value[index],
        title: songData.title || songs.value[index].title,
        artist: songData.artist || songs.value[index].artist,
        fileName: songData.fileName || songs.value[index].fileName,
        emoji: songData.emoji || songs.value[index].emoji,
        description: songData.description !== undefined ? songData.description : songs.value[index].description,
        updatedAt: new Date().toISOString(),
      };
      saveSongs(songs.value);
      return songs.value[index];
    }
    return null;
  };

  // Remove song
  const removeSong = (songId) => {
    const index = songs.value.findIndex(s => s.id === songId);
    if (index !== -1) {
      songs.value.splice(index, 1);
      saveSongs(songs.value);
      
      // If removed song was playing, stop
      if (currentSongIndex.value === index) {
        stop();
        currentSongIndex.value = null;
      } else if (currentSongIndex.value > index) {
        currentSongIndex.value--;
      }
    }
  };

  // Play song
  const playSong = (index, audioElement = null) => {
    if (index >= 0 && index < songs.value.length) {
      currentSongIndex.value = index;
      if (audioElement) {
        // Load the new source
        audioElement.load();
        // Play after a short delay to ensure src is updated
        const playPromise = audioElement.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              isPlaying.value = true;
            })
            .catch(err => {
              console.error('Error playing song:', err);
              isPlaying.value = false;
            });
        }
      }
    }
  };

  // Play next song
  const playNext = (audioElement = null) => {
    if (songs.value.length === 0) return;
    const nextIndex = currentSongIndex.value === null 
      ? 0 
      : (currentSongIndex.value + 1) % songs.value.length;
    playSong(nextIndex, audioElement);
  };

  // Play previous song
  const playPrevious = (audioElement = null) => {
    if (songs.value.length === 0) return;
    const prevIndex = currentSongIndex.value === null 
      ? songs.value.length - 1 
      : (currentSongIndex.value - 1 + songs.value.length) % songs.value.length;
    playSong(prevIndex, audioElement);
  };

  // Toggle play/pause
  const togglePlayPause = (audioElement = null) => {
    if (!audioElement) return;
    
    if (isPlaying.value) {
      audioElement.pause();
      isPlaying.value = false;
    } else {
      if (currentSongIndex.value === null && songs.value.length > 0) {
        playSong(0, audioElement);
      } else {
        audioElement.play().catch(err => {
          console.error('Error playing song:', err);
        });
        isPlaying.value = true;
      }
    }
  };

  // Stop
  const stop = (audioElement = null) => {
    if (audioElement) {
      audioElement.pause();
      audioElement.currentTime = 0;
    }
    isPlaying.value = false;
  };

  // Handle audio ended
  const handleAudioEnded = (audioElement = null) => {
    isPlaying.value = false;
    // Auto-play next song
    if (songs.value.length > 0) {
      const nextIndex = currentSongIndex.value === null 
        ? 0 
        : (currentSongIndex.value + 1) % songs.value.length;
      playSong(nextIndex, audioElement);
    }
  };

  // Handle audio play
  const handleAudioPlay = () => {
    isPlaying.value = true;
  };

  // Handle audio pause
  const handleAudioPause = () => {
    isPlaying.value = false;
  };

  // Exit admin mode
  const exitAdminMode = () => {
    isAdminMode.value = false;
    showAddSongForm.value = false;
    editingSongId.value = null;
    adminCodeInput.value = '';
  };

  return {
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
  };
}

