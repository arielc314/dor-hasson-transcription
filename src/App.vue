<template>
  <div class="app-container">
    <!-- Floating cats in background -->
    <div
      v-for="(cat, index) in floatingCats"
      :key="index"
      class="cat-emoji"
      :style="cat.style"
    >
      {{ cat.emoji }}
    </div>

    <header class="app-header">
      <div class="header-content">
        <h1 class="main-title">
          <span class="star-emoji">⭐</span>
          תמלול בעברית
          <span class="star-emoji">⭐</span>
        </h1>
        <p class="subtitle">
          האפליקציה של <strong class="dor-name">דור חסון</strong>
        </p>
        <div class="cat-badge">🐱</div>
      </div>
    </header>

    <main class="main-content">
      <TranscriptionApp />
    </main>

    <footer class="app-footer">
      <p>נבנה במיוחד עבור <strong>דור חסון</strong> 💫</p>
      <div class="footer-cats">
        <span class="footer-cat">🐈</span>
        <span class="footer-cat">😸</span>
        <span class="footer-cat">😹</span>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import TranscriptionApp from "./components/TranscriptionApp.vue";

const floatingCats = ref([]);

const catEmojis = ["🐱", "🐈", "😸", "😹", "😺", "😻", "🙀", "😿", "😾"];

function createFloatingCat() {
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
}

onMounted(() => {
  // Create random floating cats
  for (let i = 0; i < 5; i++) {
    setTimeout(() => {
      floatingCats.value.push(createFloatingCat());
    }, i * 2000);
  }
});
</script>

<style scoped>
.app-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  position: relative;
}

.app-header {
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.2) 0%,
    rgba(255, 255, 255, 0.1) 100%
  );
  backdrop-filter: blur(10px);
  padding: 2rem;
  text-align: center;
  border-bottom: 3px solid rgba(255, 255, 255, 0.3);
  position: relative;
  overflow: hidden;
}

.header-content {
  position: relative;
  z-index: 10;
}

.main-title {
  font-size: 3rem;
  color: white;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3);
  margin-bottom: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 1rem;
}

.star-emoji {
  animation: spin 3s linear infinite;
  display: inline-block;
}

.subtitle {
  font-size: 1.5rem;
  color: rgba(255, 255, 255, 0.9);
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.3);
}

.dor-name {
  color: #ffd700;
  font-size: 1.8rem;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
  animation: bounce 2s ease-in-out infinite;
  display: inline-block;
}

.cat-badge {
  position: absolute;
  top: 10px;
  left: 20px;
  font-size: 3rem;
  animation: float 4s ease-in-out infinite;
  opacity: 0.7;
  transform: rotate(-15deg);
}

.main-content {
  flex: 1;
  padding: 2rem;
  display: flex;
  justify-content: center;
  align-items: flex-start;
}

.app-footer {
  background: linear-gradient(
    135deg,
    rgba(0, 0, 0, 0.2) 0%,
    rgba(0, 0, 0, 0.1) 100%
  );
  backdrop-filter: blur(10px);
  padding: 1.5rem;
  text-align: center;
  color: white;
  border-top: 2px solid rgba(255, 255, 255, 0.2);
}

.footer-cats {
  margin-top: 0.5rem;
  display: flex;
  justify-content: center;
  gap: 1rem;
}

.footer-cat {
  font-size: 1.5rem;
  animation: bounce 2s ease-in-out infinite;
  display: inline-block;
}

.footer-cat:nth-child(2) {
  animation-delay: 0.3s;
}

.footer-cat:nth-child(3) {
  animation-delay: 0.6s;
}

@media (max-width: 768px) {
  .main-title {
    font-size: 2rem;
  }

  .subtitle {
    font-size: 1.2rem;
  }

  .dor-name {
    font-size: 1.4rem;
  }
}
</style>
