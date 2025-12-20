<template>
  <div class="app-container">
    <!-- Navigation Bar -->
    <NavigationBar />

    <!-- Floating cats in background -->
    <div
      v-for="(cat, index) in floatingCats"
      :key="index"
      class="cat-emoji"
      :style="cat.style"
      aria-hidden="true"
    >
      {{ cat.emoji }}
    </div>

    <header class="app-header">
      <div class="header-content">
        <h1 class="main-title">
          <span class="star-emoji" aria-hidden="true">⭐</span>
          תמלול בעברית
          <span class="star-emoji" aria-hidden="true">⭐</span>
        </h1>
        <p class="subtitle">
          האפליקציה של <strong class="dor-name">דור חסון</strong>
        </p>
        <div class="cat-badge" aria-hidden="true">🐱</div>
      </div>
    </header>

    <main class="main-content">
      <TranscriptionApp />
    </main>

    <footer class="app-footer">
      <p>נבנה במיוחד עבור <strong>דור חסון</strong> 💫</p>
      <div class="footer-cats" aria-hidden="true">
        <span class="footer-cat">🐈</span>
        <span class="footer-cat">😸</span>
        <span class="footer-cat">😹</span>
      </div>
    </footer>

    <!-- Cat Songs Player - Always Available -->
    <CatSongsPlayer />
  </div>
</template>

<script setup>
import { onMounted } from "vue";
import TranscriptionApp from "./components/TranscriptionApp.vue";
import NavigationBar from "./components/NavigationBar.vue";
import CatSongsPlayer from "./components/CatSongsPlayer.vue";
import { useAnimations } from "./composables/useAnimations";

// Use animations composable
const { floatingCats, initializeFloatingCats } = useAnimations();

onMounted(() => {
  // Initialize floating cats
  initializeFloatingCats(5);
});
</script>

<style scoped>
/* ===== App Container ===== */
.app-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  position: relative;
}

/* ===== Header ===== */
.app-header {
  background: var(--gradient-glass-premium);
  backdrop-filter: var(--glass-blur-premium);
  -webkit-backdrop-filter: var(--glass-blur-premium);
  padding: var(--spacing-3xl) var(--spacing-xl);
  text-align: center;
  border-bottom: 1px solid var(--glass-border-premium);
  position: relative;
  overflow: hidden;
  box-shadow: var(--shadow-floating), inset 0 1px 0 rgba(255, 255, 255, 0.6),
    inset 0 -1px 0 rgba(255, 255, 255, 0.2);
  transition: all var(--transition-smooth);
}

.app-header::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.5),
    transparent
  );
}

.header-content {
  position: relative;
  z-index: var(--z-elevated);
}

.main-title {
  font-size: var(--font-size-5xl);
  font-weight: var(--font-weight-extrabold);
  background: var(--gradient-text-premium);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  background-size: 300% 300%;
  animation: gradient-animate 6s ease infinite;
  margin-bottom: var(--spacing-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-lg);
  letter-spacing: var(--letter-spacing-tight);
  line-height: var(--line-height-tight);
  filter: drop-shadow(0 4px 8px rgba(139, 92, 246, 0.2))
    drop-shadow(0 2px 4px rgba(14, 165, 233, 0.15))
    drop-shadow(0 0 20px rgba(236, 72, 153, 0.1));
  position: relative;
  text-shadow: 0 0 30px rgba(139, 92, 246, 0.3);
}

.star-emoji {
  animation: spin 3s linear infinite;
  display: inline-block;
}

.subtitle {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-medium);
  color: var(--color-gray-700);
  letter-spacing: var(--letter-spacing-wide);
  line-height: var(--line-height-normal);
  opacity: 0.9;
}

.dor-name {
  background: linear-gradient(
    135deg,
    var(--color-primary-600) 0%,
    var(--color-secondary-500) 50%,
    var(--color-accent-500) 100%
  );
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  background-size: 200% 200%;
  animation: gradient-animate 4s ease infinite,
    bounce-soft 3s ease-in-out infinite;
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  display: inline-block;
  position: relative;
  filter: drop-shadow(0 4px 8px rgba(139, 92, 246, 0.3))
    drop-shadow(0 2px 4px rgba(14, 165, 233, 0.2))
    drop-shadow(0 0 20px rgba(236, 72, 153, 0.15));
}

.dor-name::before {
  content: "🐾";
  position: absolute;
  right: -30px;
  top: 50%;
  transform: translateY(-50%);
  font-size: var(--font-size-xl);
  opacity: 0.5;
  animation: bounce 2s ease-in-out infinite;
}

.dor-name::after {
  content: "🐾";
  position: absolute;
  left: -30px;
  top: 50%;
  transform: translateY(-50%);
  font-size: var(--font-size-xl);
  opacity: 0.5;
  animation: bounce 2s ease-in-out infinite 0.5s;
}

@keyframes shine {
  0%,
  100% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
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

.cat-badge {
  position: absolute;
  top: var(--spacing-lg);
  left: var(--spacing-2xl);
  font-size: var(--font-size-5xl);
  animation: float 4s ease-in-out infinite;
  opacity: 0.8;
  transform: rotate(-15deg);
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.3));
  transition: transform var(--transition-base);
}

.cat-badge:hover {
  transform: rotate(-10deg) scale(1.1);
}

/* ===== Main Content ===== */
.main-content {
  flex: 1;
  padding: var(--spacing-2xl) var(--spacing-xl);
  display: flex;
  justify-content: center;
  align-items: flex-start;
  position: relative;
  z-index: var(--z-base);
}

/* ===== Footer ===== */
.app-footer {
  background: var(--gradient-glass-premium);
  backdrop-filter: var(--glass-blur-premium);
  -webkit-backdrop-filter: var(--glass-blur-premium);
  padding: var(--spacing-xl) var(--spacing-lg);
  text-align: center;
  color: var(--color-gray-700);
  border-top: 1px solid var(--glass-border-premium);
  box-shadow: var(--shadow-floating), inset 0 1px 0 rgba(255, 255, 255, 0.5),
    inset 0 -1px 0 rgba(255, 255, 255, 0.2);
  position: relative;
  z-index: var(--z-base);
  font-size: var(--font-size-base);
  line-height: var(--line-height-normal);
  font-weight: var(--font-weight-medium);
}

.app-footer::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.3),
    transparent
  );
}

.footer-cats {
  margin-top: var(--spacing-sm);
  display: flex;
  justify-content: center;
  gap: var(--spacing-md);
}

.footer-cat {
  font-size: var(--font-size-2xl);
  animation: bounce 2s ease-in-out infinite;
  display: inline-block;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
  transition: transform var(--transition-base);
}

.footer-cat:hover {
  transform: scale(1.2) rotate(10deg);
}

.footer-cat:nth-child(2) {
  animation-delay: 0.3s;
}

.footer-cat:nth-child(3) {
  animation-delay: 0.6s;
}

/* ===== Responsive Design ===== */
@media (max-width: 768px) {
  .app-header {
    padding: var(--spacing-xl) var(--spacing-lg);
  }

  .main-title {
    font-size: var(--font-size-4xl);
    gap: var(--spacing-md);
  }

  .subtitle {
    font-size: var(--font-size-xl);
  }

  .dor-name {
    font-size: var(--font-size-2xl);
  }

  .cat-badge {
    font-size: var(--font-size-4xl);
    top: var(--spacing-md);
    left: var(--spacing-lg);
  }

  .main-content {
    padding: var(--spacing-xl) var(--spacing-lg);
  }
}

@media (max-width: 480px) {
  .main-title {
    font-size: var(--font-size-3xl);
  }

  .subtitle {
    font-size: var(--font-size-lg);
  }

  .dor-name {
    font-size: var(--font-size-xl);
  }
}
</style>
