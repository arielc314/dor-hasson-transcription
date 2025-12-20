/**
 * Composable for Animations
 * ניהול אנימציות ואפקטים ויזואליים - ארכיטקטורה מתואמת
 */

import { ref, onMounted } from 'vue';

export function useAnimations() {
  const randomCats = ref([]);
  const floatingCats = ref([]);
  
  const catEmojis = ['🐱', '🐈', '😸', '😹', '😺', '😻', '🙀', '😿', '😾', '🐾'];

  // Spawn random cat animation
  const spawnRandomCat = () => {
    const emoji = catEmojis[Math.floor(Math.random() * catEmojis.length)];
    const left = Math.random() * 80 + 10;
    const top = Math.random() * 80 + 10;

    const cat = {
      emoji,
      style: {
        left: `${left}%`,
        top: `${top}%`,
      },
    };

    randomCats.value.push(cat);

    setTimeout(() => {
      const index = randomCats.value.indexOf(cat);
      if (index > -1) {
        randomCats.value.splice(index, 1);
      }
    }, 3000);
  };

  // Create floating cat
  const createFloatingCat = () => {
    const emoji = catEmojis[Math.floor(Math.random() * catEmojis.length)];
    const left = Math.random() * 100;
    const top = Math.random() * 100;
    const delay = Math.random() * 3;

    return {
      emoji,
      style: {
        left: `${left}%`,
        top: `${top}%`,
        animationDelay: `${delay}s`,
      },
    };
  };

  // Initialize floating cats
  const initializeFloatingCats = (count = 5) => {
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        floatingCats.value.push(createFloatingCat());
      }, i * 2000);
    }
  };

  // Spawn cat during transcription (with probability)
  const maybeSpawnCat = (probability = 0.3) => {
    if (Math.random() > probability) {
      spawnRandomCat();
    }
  };

  onMounted(() => {
    // Spawn initial random cat
    setTimeout(() => {
      spawnRandomCat();
    }, 2000);
  });

  return {
    randomCats,
    floatingCats,
    spawnRandomCat,
    createFloatingCat,
    initializeFloatingCats,
    maybeSpawnCat,
  };
}

