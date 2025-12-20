<template>
  <nav
    class="navigation-bar"
    :class="{
      'mobile-menu-open': isMobileMenuOpen,
      scrolled: isScrolled,
      'search-focused': isSearchFocused,
    }"
    ref="navRef"
  >
    <!-- Animated Background -->
    <div class="nav-background">
      <div class="nav-gradient-orb nav-gradient-orb-1"></div>
      <div class="nav-gradient-orb nav-gradient-orb-2"></div>
      <div class="nav-gradient-orb nav-gradient-orb-3"></div>
    </div>

    <div class="nav-container">
      <!-- Logo/Brand with enhanced animation -->
      <div class="nav-brand">
        <button
          @click="scrollToTop"
          class="brand-link"
          aria-label="חזור למעלה"
          @keydown.enter="scrollToTop"
          @keydown.space.prevent="scrollToTop"
        >
          <div class="brand-icon-wrapper">
            <span class="brand-icon" aria-hidden="true">⭐</span>
          </div>
          <span class="brand-text">
            <span class="brand-text-main">תמלול בעברית</span>
            <span class="brand-text-shine"></span>
          </span>
        </button>
      </div>

      <!-- Search Bar (Desktop) -->
      <div class="nav-search-wrapper" v-if="showSearch">
        <div class="nav-search">
          <span class="search-icon">🔍</span>
          <input
            type="text"
            v-model="searchQuery"
            @focus="isSearchFocused = true"
            @blur="isSearchFocused = false"
            @keydown.esc="
              searchQuery = '';
              isSearchFocused = false;
            "
            @keydown.enter="handleSearch"
            placeholder="חפש... (Ctrl+K)"
            class="search-input"
            aria-label="חיפוש"
            ref="searchInputRef"
          />
          <button
            v-if="searchQuery"
            @click="clearSearch"
            class="search-clear"
            aria-label="נקה חיפוש"
          >
            ✕
          </button>
        </div>
        <transition name="search-results">
          <div
            v-if="searchQuery && searchResults.length > 0"
            class="search-results"
          >
            <div
              v-for="result in searchResults"
              :key="result.id"
              @click="handleSearchResult(result)"
              class="search-result-item"
            >
              <span class="result-icon">{{ result.icon }}</span>
              <div class="result-content">
                <span class="result-title">{{ result.title }}</span>
                <span class="result-description">{{ result.description }}</span>
              </div>
            </div>
          </div>
        </transition>
      </div>

      <!-- Desktop Menu with enhanced items -->
      <ul class="nav-menu" role="menubar" v-if="!showSearch">
        <li
          v-for="(item, index) in menuItems"
          :key="item.id"
          role="none"
          :style="{ '--item-index': index }"
        >
          <button
            @click="handleMenuClick(item)"
            class="nav-item"
            :class="{ active: activeItem === item.id, 'has-badge': item.badge }"
            :aria-label="item.label"
            :aria-current="activeItem === item.id ? 'page' : undefined"
            role="menuitem"
            @keydown.enter="handleMenuClick(item)"
            @keydown.space.prevent="handleMenuClick(item)"
          >
            <span class="nav-item-background"></span>
            <span class="nav-icon-wrapper">
              <span class="nav-icon" aria-hidden="true">{{ item.icon }}</span>
            </span>
            <span class="nav-label">{{ item.label }}</span>
            <span v-if="item.badge" class="nav-badge">{{ item.badge }}</span>
            <div class="nav-item-ripple"></div>
          </button>
        </li>
      </ul>

      <!-- Progress Indicator (when scrolled) -->
      <div
        v-if="isScrolled"
        class="nav-progress"
        :style="{ width: scrollProgress + '%' }"
      ></div>

      <!-- Right Side Actions -->
      <div class="nav-actions">
        <!-- Time Display (Desktop only) -->
        <div class="time-display" v-if="!isMobile">
          <div class="time-text">{{ currentTime }}</div>
          <div class="date-text">{{ currentDate }}</div>
        </div>

        <!-- Quick Actions Menu -->
        <div class="quick-actions-wrapper">
          <button
            @click="toggleQuickActions"
            class="action-btn quick-actions-btn"
            :class="{ active: showQuickActions }"
            aria-label="פעולות מהירות"
            title="פעולות מהירות (Ctrl+/)"
          >
            <span class="action-icon">⚡</span>
          </button>
          <transition name="quick-actions-dropdown">
            <div v-if="showQuickActions" class="quick-actions-dropdown">
              <div class="quick-actions-header">
                <h3>⚡ פעולות מהירות</h3>
              </div>
              <div class="quick-actions-grid">
                <button
                  v-for="action in quickActions"
                  :key="action.id"
                  @click="executeQuickAction(action)"
                  class="quick-action-item"
                  :class="{ highlight: action.highlight }"
                >
                  <span class="quick-action-icon">{{ action.icon }}</span>
                  <div class="quick-action-content">
                    <span class="quick-action-title">{{ action.title }}</span>
                    <span class="quick-action-shortcut">{{
                      action.shortcut
                    }}</span>
                  </div>
                </button>
              </div>
            </div>
          </transition>
        </div>

        <!-- Search Toggle -->
        <button
          @click="toggleSearch"
          class="action-btn search-toggle"
          :class="{ active: showSearch }"
          :aria-label="showSearch ? 'סגור חיפוש' : 'פתח חיפוש'"
          :title="showSearch ? 'סגור חיפוש' : 'פתח חיפוש (Ctrl+K)'"
        >
          <span class="action-icon">🔍</span>
          <span class="action-glow"></span>
        </button>

        <!-- Focus Mode Toggle -->
        <button
          @click="toggleFocusMode"
          class="action-btn focus-mode-btn"
          :class="{ active: isFocusMode }"
          :aria-label="isFocusMode ? 'כבה מצב מיקוד' : 'הפעל מצב מיקוד'"
          :title="isFocusMode ? 'מצב מיקוד פעיל' : 'הפעל מצב מיקוד'"
        >
          <span class="action-icon">{{ isFocusMode ? "🎯" : "🔘" }}</span>
          <span class="action-glow"></span>
        </button>

        <!-- View Mode Toggle -->
        <button
          @click="toggleViewMode"
          class="action-btn view-mode-btn"
          :class="{ active: isCompactView }"
          :aria-label="isCompactView ? 'תצוגה מורחבת' : 'תצוגה קומפקטית'"
          :title="isCompactView ? 'תצוגה קומפקטית' : 'תצוגה מורחבת'"
        >
          <span class="action-icon">{{ isCompactView ? "⊞" : "⊟" }}</span>
          <span class="action-glow"></span>
        </button>

        <!-- Theme Toggle -->
        <button
          @click="toggleTheme"
          class="action-btn theme-toggle"
          :aria-label="isDarkMode ? 'עבור למצב בהיר' : 'עבור למצב כהה'"
          :title="isDarkMode ? 'מצב כהה פעיל' : 'מצב בהיר פעיל'"
        >
          <span class="action-icon">{{ isDarkMode ? "🌙" : "☀️" }}</span>
          <span class="action-glow"></span>
        </button>

        <!-- Quick Stats -->
        <button
          @click="showStats"
          class="action-btn stats-btn"
          aria-label="סטטיסטיקות"
          title="צפה בסטטיסטיקות"
        >
          <span class="action-icon">📊</span>
          <span v-if="transcriptionCount > 0" class="action-badge">{{
            transcriptionCount
          }}</span>
          <span class="action-glow"></span>
        </button>

        <!-- Recent Activity -->
        <div class="recent-activity-wrapper">
          <button
            @click="toggleRecentActivity"
            class="action-btn recent-activity-btn"
            :class="{ active: showRecentActivity }"
            aria-label="פעילות אחרונה"
            title="פעילות אחרונה"
          >
            <span class="action-icon">🕐</span>
            <span v-if="recentActivities.length > 0" class="action-badge">{{
              recentActivities.length
            }}</span>
          </button>
          <transition name="recent-activity-dropdown">
            <div v-if="showRecentActivity" class="recent-activity-dropdown">
              <div class="recent-activity-header">
                <h3>🕐 פעילות אחרונה</h3>
                <button @click="clearRecentActivity" class="clear-btn">
                  נקה הכל
                </button>
              </div>
              <div class="recent-activity-list">
                <div v-if="recentActivities.length === 0" class="no-activity">
                  אין פעילות אחרונה 🐾
                </div>
                <div
                  v-else
                  v-for="activity in recentActivities"
                  :key="activity.id"
                  @click="handleActivityClick(activity)"
                  class="activity-item"
                >
                  <span class="activity-icon">{{ activity.icon }}</span>
                  <div class="activity-content">
                    <p class="activity-title">{{ activity.title }}</p>
                    <p class="activity-time">{{ activity.time }}</p>
                  </div>
                </div>
              </div>
            </div>
          </transition>
        </div>

        <!-- Keyboard Shortcuts -->
        <button
          @click="showShortcuts"
          class="action-btn shortcuts-btn"
          aria-label="קיצורי מקלדת"
          title="קיצורי מקלדת"
        >
          <span class="action-icon">⌨️</span>
          <span class="action-glow"></span>
        </button>

        <!-- Help & Tips -->
        <button
          @click="showHelpTips"
          class="action-btn help-btn"
          aria-label="עזרה וטיפים"
          title="עזרה וטיפים"
        >
          <span class="action-icon">💡</span>
          <span class="action-glow"></span>
        </button>

        <!-- Notifications -->
        <div class="notifications-wrapper">
          <button
            @click="toggleNotifications"
            class="action-btn notifications-btn"
            :class="{ 'has-notifications': unreadNotifications > 0 }"
            aria-label="התראות"
            title="התראות"
          >
            <span class="action-icon">🔔</span>
            <span v-if="unreadNotifications > 0" class="action-badge">{{
              unreadNotifications
            }}</span>
            <span class="notification-pulse"></span>
          </button>
          <transition name="notifications-dropdown">
            <div
              v-if="showNotificationsDropdown"
              class="notifications-dropdown"
            >
              <div class="notifications-header">
                <h3>התראות</h3>
                <button @click="clearNotifications" class="clear-btn">
                  נקה הכל
                </button>
              </div>
              <div class="notifications-list">
                <div v-if="notifications.length === 0" class="no-notifications">
                  אין התראות חדשות 🐾
                </div>
                <div
                  v-else
                  class="notification-item"
                  v-for="notif in notifications"
                  :key="notif.id"
                >
                  <span class="notification-icon">{{ notif.icon }}</span>
                  <div class="notification-content">
                    <p class="notification-title">{{ notif.title }}</p>
                    <p class="notification-time">{{ notif.time }}</p>
                  </div>
                </div>
              </div>
            </div>
          </transition>
        </div>

        <!-- User Profile / Settings -->
        <div class="profile-wrapper">
          <button
            @click="toggleProfileMenu"
            class="action-btn profile-btn"
            aria-label="פרופיל והגדרות"
            title="פרופיל והגדרות"
          >
            <div class="profile-avatar">
              <span>🐱</span>
            </div>
          </button>
          <transition name="profile-dropdown">
            <div v-if="showProfileMenu" class="profile-dropdown">
              <div class="profile-header">
                <div class="profile-info">
                  <div class="profile-avatar-large">🐱</div>
                  <div>
                    <p class="profile-name">דור חסון</p>
                    <p class="profile-email">user@example.com</p>
                  </div>
                </div>
              </div>
              <div class="profile-menu-items">
                <button
                  @click="handleMenuClick({ id: 'settings', action: () => {} })"
                  class="profile-menu-item"
                >
                  <span>⚙️</span>
                  <span>הגדרות</span>
                </button>
                <button
                  @click="handleMenuClick({ id: 'export', action: () => {} })"
                  class="profile-menu-item"
                >
                  <span>💾</span>
                  <span>ייצוא נתונים</span>
                </button>
                <button
                  @click="handleMenuClick({ id: 'history', action: () => {} })"
                  class="profile-menu-item"
                >
                  <span>📜</span>
                  <span>היסטוריה</span>
                </button>
                <button
                  @click="
                    handleMenuClick({ id: 'preferences', action: () => {} })
                  "
                  class="profile-menu-item"
                >
                  <span>🎨</span>
                  <span>העדפות עיצוב</span>
                </button>
                <div class="profile-menu-divider"></div>
                <button
                  @click="handleMenuClick({ id: 'logout', action: () => {} })"
                  class="profile-menu-item danger"
                >
                  <span>🚪</span>
                  <span>התנתק</span>
                </button>
              </div>
            </div>
          </transition>
        </div>
      </div>

      <!-- Mobile Menu Toggle with enhanced animation -->
      <button
        @click="toggleMobileMenu"
        class="mobile-menu-toggle"
        :aria-expanded="isMobileMenuOpen"
        aria-label="תפריט"
        aria-controls="mobile-menu"
      >
        <div class="hamburger-container">
          <span
            class="hamburger-line"
            :class="{ active: isMobileMenuOpen }"
          ></span>
          <span
            class="hamburger-line"
            :class="{ active: isMobileMenuOpen }"
          ></span>
          <span
            class="hamburger-line"
            :class="{ active: isMobileMenuOpen }"
          ></span>
        </div>
      </button>
    </div>

    <!-- Enhanced Mobile Menu -->
    <transition name="mobile-menu">
      <div
        v-if="isMobileMenuOpen"
        id="mobile-menu"
        class="mobile-menu"
        role="menu"
      >
        <div class="mobile-menu-header">
          <div class="mobile-profile">
            <div class="mobile-profile-avatar">🐱</div>
            <div>
              <p class="mobile-profile-name">דור חסון</p>
              <p class="mobile-profile-status">מחובר</p>
            </div>
          </div>
          <button @click="toggleMobileMenu" class="mobile-close-btn">✕</button>
        </div>
        <div class="mobile-menu-content">
          <!-- Mobile Search -->
          <div class="mobile-search">
            <input
              type="text"
              v-model="searchQuery"
              @keydown.enter="handleSearch"
              placeholder="חפש..."
              class="mobile-search-input"
              aria-label="חיפוש"
            />
          </div>

          <button
            v-for="(item, index) in menuItems"
            :key="item.id"
            @click="handleMenuClick(item)"
            class="mobile-menu-item"
            :class="{ active: activeItem === item.id }"
            :aria-label="item.label"
            :aria-current="activeItem === item.id ? 'page' : undefined"
            role="menuitem"
            :style="{ '--item-index': index }"
          >
            <span class="mobile-menu-icon-wrapper">
              <span class="mobile-menu-icon" aria-hidden="true">{{
                item.icon
              }}</span>
            </span>
            <span class="mobile-menu-label">{{ item.label }}</span>
            <span v-if="item.badge" class="mobile-menu-badge">{{
              item.badge
            }}</span>
          </button>
        </div>
        <div class="mobile-menu-footer">
          <button @click="toggleTheme" class="mobile-action-btn">
            <span>{{ isDarkMode ? "🌙" : "☀️" }}</span>
            <span>{{ isDarkMode ? "מצב כהה" : "מצב בהיר" }}</span>
          </button>
          <button @click="toggleFocusMode" class="mobile-action-btn">
            <span>{{ isFocusMode ? "🎯" : "🔘" }}</span>
            <span>{{ isFocusMode ? "מצב מיקוד" : "כבה מיקוד" }}</span>
          </button>
          <button @click="showStats" class="mobile-action-btn">
            <span>📊</span>
            <span>סטטיסטיקות</span>
          </button>
          <button @click="showShortcuts" class="mobile-action-btn">
            <span>⌨️</span>
            <span>קיצורי מקלדת</span>
          </button>
        </div>
      </div>
    </transition>
  </nav>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch, nextTick } from "vue";

const isMobileMenuOpen = ref(false);
const activeItem = ref(null);
const isScrolled = ref(false);
const isDarkMode = ref(false);
const showNotificationsDropdown = ref(false);
const showProfileMenu = ref(false);
const transcriptionCount = ref(0);
const unreadNotifications = ref(2);
const showSearch = ref(false);
const searchQuery = ref("");
const isSearchFocused = ref(false);
const searchInputRef = ref(null);
const navRef = ref(null);
const scrollProgress = ref(0);
const showQuickActions = ref(false);
const showRecentActivity = ref(false);
const isFocusMode = ref(false);
const isCompactView = ref(false);
const isMobile = ref(false);
const currentTime = ref("");
const currentDate = ref("");
const timeInterval = ref(null);
const recentActivities = ref([
  {
    id: 1,
    icon: "🎤",
    title: "תמלול חדש נוצר",
    time: "לפני 10 דקות",
    action: () => {},
  },
  {
    id: 2,
    icon: "💾",
    title: "תמלול נשמר",
    time: "לפני 30 דקות",
    action: () => {},
  },
]);

const notifications = ref([
  {
    id: 1,
    icon: "✅",
    title: "תמלול הושלם בהצלחה",
    time: "לפני 5 דקות",
  },
  {
    id: 2,
    icon: "🎵",
    title: "שיר חדש נוסף לספרייה",
    time: "לפני שעה",
  },
]);

// Search functionality
const searchResults = computed(() => {
  if (!searchQuery.value.trim()) return [];

  const query = searchQuery.value.toLowerCase();
  const results = [];

  // Search in menu items
  menuItems.forEach((item) => {
    if (
      item.label.toLowerCase().includes(query) ||
      item.id.toLowerCase().includes(query)
    ) {
      results.push({
        id: `menu-${item.id}`,
        type: "menu",
        icon: item.icon,
        title: item.label,
        description: "פריט תפריט",
        action: () => handleMenuClick(item),
      });
    }
  });

  // Add quick actions
  if (
    query.includes("תמלול") ||
    query.includes("התחל") ||
    query.includes("זמן אמת")
  ) {
    results.push({
      id: "quick-transcribe",
      type: "action",
      icon: "🎤",
      title: "תמלול בזמן אמת",
      description: "פתח תמלול בזמן אמת",
      action: () => {
        const transcriptionSection = document.querySelector(
          ".transcription-container"
        );
        if (transcriptionSection) {
          transcriptionSection.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
          setTimeout(() => {
            const regularBtn = Array.from(
              document.querySelectorAll(".mode-btn")
            ).find((btn) => btn.textContent.includes("תמלול בזמן אמת"));
            if (regularBtn) regularBtn.click();
          }, 300);
        }
        clearSearch();
      },
    });
  }

  if (
    query.includes("קובץ") ||
    query.includes("שמע") ||
    query.includes("file")
  ) {
    results.push({
      id: "file-transcribe",
      type: "action",
      icon: "📁",
      title: "תמלול קובץ שמע",
      description: "העלה קובץ שמע לתמלול",
      action: () => {
        const transcriptionSection = document.querySelector(
          ".transcription-container"
        );
        if (transcriptionSection) {
          transcriptionSection.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
          setTimeout(() => {
            const fileBtn = Array.from(
              document.querySelectorAll(".mode-btn")
            ).find((btn) => btn.textContent.includes("תמלול קובץ שמע"));
            if (fileBtn) fileBtn.click();
          }, 300);
        }
        clearSearch();
      },
    });
  }

  if (
    query.includes("ייצא") ||
    query.includes("export") ||
    query.includes("שמור")
  ) {
    results.push({
      id: "export-transcription",
      type: "action",
      icon: "📤",
      title: "ייצא תמלול",
      description: "ייצא את התמלול לפורמטים שונים",
      action: () => {
        const exportBtn = document.querySelector(".export-btn");
        if (exportBtn) {
          exportBtn.click();
        } else {
          alert("אנא בחר תמלול תחילה");
        }
        clearSearch();
      },
    });
  }

  if (query.includes("סטט") || query.includes("stats")) {
    results.push({
      id: "quick-stats",
      type: "action",
      icon: "📊",
      title: "סטטיסטיקות",
      description: "צפה בסטטיסטיקות",
      action: () => {
        showStats();
        clearSearch();
      },
    });
  }

  return results.slice(0, 5); // Limit to 5 results
});

const toggleSearch = () => {
  showSearch.value = !showSearch.value;
  if (showSearch.value) {
    nextTick(() => {
      searchInputRef.value?.focus();
    });
  } else {
    searchQuery.value = "";
    isSearchFocused.value = false;
  }
};

const clearSearch = () => {
  searchQuery.value = "";
  isSearchFocused.value = false;
  showSearch.value = false;
};

const handleSearch = () => {
  if (searchResults.value.length > 0) {
    searchResults.value[0].action();
  }
};

const handleSearchResult = (result) => {
  if (result.action) {
    result.action();
  }
};

const menuItems = [
  {
    id: "home",
    label: "בית",
    icon: "🏠",
    badge: null,
    action: () => scrollToTop(),
  },
  {
    id: "transcribe",
    label: "תמלול בזמן אמת",
    icon: "🎤",
    badge: null,
    action: () => {
      const transcriptionSection = document.querySelector(
        ".transcription-container"
      );
      if (transcriptionSection) {
        transcriptionSection.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
        // Try to switch to regular mode
        setTimeout(() => {
          const modeBtn = document.querySelector(
            '.mode-btn[aria-pressed="true"]'
          );
          const regularBtn = Array.from(
            document.querySelectorAll(".mode-btn")
          ).find((btn) => btn.textContent.includes("תמלול בזמן אמת"));
          if (regularBtn) regularBtn.click();
        }, 300);
      }
    },
  },
  {
    id: "file-transcribe",
    label: "תמלול קובץ שמע",
    icon: "📁",
    badge: "חדש",
    action: () => {
      const transcriptionSection = document.querySelector(
        ".transcription-container"
      );
      if (transcriptionSection) {
        transcriptionSection.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
        // Try to switch to file mode
        setTimeout(() => {
          const fileBtn = Array.from(
            document.querySelectorAll(".mode-btn")
          ).find((btn) => btn.textContent.includes("תמלול קובץ שמע"));
          if (fileBtn) fileBtn.click();
        }, 300);
      }
    },
  },
  {
    id: "library",
    label: "ספרייה",
    icon: "📚",
    badge: null,
    action: () => {
      alert("ספריית התמלולים - תכונה זו תתווסף בקרוב 📚");
    },
  },
  {
    id: "about",
    label: "אודות",
    icon: "✨",
    badge: null,
    action: () => {
      alert(
        "אודות: אפליקציית תמלול בעברית - נבנתה במיוחד עבור דור חסון 🐱\n\nגרסה: 2.0.0\nתאריך: 2024"
      );
    },
  },
  {
    id: "help",
    label: "עזרה",
    icon: "❓",
    badge: null,
    action: () => {
      alert(
        "עזרה: לחץ על כפתור התמלול כדי להתחיל. השתמש ב-Chrome או Edge לקבלת התוצאות הטובות ביותר 🐾\n\nקיצורי מקלדת:\n- Space: התחל/עצור תמלול\n- Esc: בטל\n- Ctrl+S: שמור"
      );
    },
  },
];

const handleMenuClick = (item) => {
  activeItem.value = item.id;
  if (item.action) {
    item.action();
  }
  // Close mobile menu after click
  if (isMobileMenuOpen.value) {
    setTimeout(() => {
      isMobileMenuOpen.value = false;
    }, 300);
  }
  // Close profile menu
  showProfileMenu.value = false;
};

const toggleMobileMenu = () => {
  isMobileMenuOpen.value = !isMobileMenuOpen.value;
  // Close other menus when opening mobile menu
  if (isMobileMenuOpen.value) {
    showNotificationsDropdown.value = false;
    showProfileMenu.value = false;
  }
};

const scrollToTop = () => {
  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
  activeItem.value = "home";
};

const toggleTheme = () => {
  isDarkMode.value = !isDarkMode.value;
  document.documentElement.classList.toggle("dark-mode", isDarkMode.value);
  // Save preference to localStorage
  localStorage.setItem("darkMode", isDarkMode.value.toString());
};

const toggleNotifications = () => {
  showNotificationsDropdown.value = !showNotificationsDropdown.value;
  if (showNotificationsDropdown.value) {
    showProfileMenu.value = false;
    // Mark notifications as read
    unreadNotifications.value = 0;
  }
};

const toggleProfileMenu = () => {
  showProfileMenu.value = !showProfileMenu.value;
  if (showProfileMenu.value) {
    showNotificationsDropdown.value = false;
  }
};

const clearNotifications = () => {
  notifications.value = [];
  unreadNotifications.value = 0;
  showNotificationsDropdown.value = false;
};

const showStats = () => {
  alert(
    `📊 סטטיסטיקות:\n\nתמלולים שבוצעו: ${transcriptionCount.value}\nזמן כולל: 0 דקות\nדיוק ממוצע: 95%\n\nהתכונה המלאה תתווסף בקרוב! 🚀`
  );
};

const quickActions = [
  {
    id: "new-transcription",
    icon: "🎤",
    title: "תמלול חדש",
    shortcut: "Ctrl+N",
    highlight: true,
    action: () => {
      const transcriptionSection = document.querySelector(
        ".transcription-container"
      );
      if (transcriptionSection) {
        transcriptionSection.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    },
  },
  {
    id: "save",
    icon: "💾",
    title: "שמור",
    shortcut: "Ctrl+S",
    action: () => {
      alert("שמירה... 💾");
    },
  },
  {
    id: "export",
    icon: "📤",
    title: "ייצא תמלול",
    shortcut: "Ctrl+E",
    action: () => {
      const exportBtn = document.querySelector(".export-btn");
      if (exportBtn) {
        exportBtn.click();
      } else {
        alert("אנא בחר תמלול תחילה");
      }
    },
  },
  {
    id: "focus-mode",
    icon: "🎯",
    title: "מצב מיקוד",
    shortcut: "Ctrl+F",
    action: () => {
      toggleFocusMode();
    },
  },
  {
    id: "settings",
    icon: "⚙️",
    title: "הגדרות",
    shortcut: "Ctrl+,",
    action: () => {
      alert("הגדרות... ⚙️");
    },
  },
  {
    id: "help",
    icon: "❓",
    title: "עזרה",
    shortcut: "?",
    action: () => {
      showHelpTips();
    },
  },
];

const toggleQuickActions = () => {
  showQuickActions.value = !showQuickActions.value;
  if (showQuickActions.value) {
    showNotificationsDropdown.value = false;
    showProfileMenu.value = false;
    showRecentActivity.value = false;
  }
};

const executeQuickAction = (action) => {
  if (action.action) {
    action.action();
  }
  showQuickActions.value = false;
};

const toggleFocusMode = () => {
  isFocusMode.value = !isFocusMode.value;
  document.body.classList.toggle("focus-mode", isFocusMode.value);
  localStorage.setItem("focusMode", isFocusMode.value.toString());
};

const toggleViewMode = () => {
  isCompactView.value = !isCompactView.value;
  document.body.classList.toggle("compact-view", isCompactView.value);
  localStorage.setItem("compactView", isCompactView.value.toString());
};

const toggleRecentActivity = () => {
  showRecentActivity.value = !showRecentActivity.value;
  if (showRecentActivity.value) {
    showNotificationsDropdown.value = false;
    showProfileMenu.value = false;
    showQuickActions.value = false;
  }
};

const handleActivityClick = (activity) => {
  if (activity.action) {
    activity.action();
  }
  showRecentActivity.value = false;
};

const clearRecentActivity = () => {
  recentActivities.value = [];
  showRecentActivity.value = false;
};

const updateTime = () => {
  const now = new Date();
  const timeOptions = { hour: "2-digit", minute: "2-digit", hour12: false };
  const dateOptions = { day: "numeric", month: "short", year: "numeric" };
  currentTime.value = now.toLocaleTimeString("he-IL", timeOptions);
  currentDate.value = now.toLocaleDateString("he-IL", dateOptions);
};

const showShortcuts = () => {
  const shortcutsModal = document.createElement("div");
  shortcutsModal.className = "shortcuts-modal";
  shortcutsModal.innerHTML = `
    <div class="shortcuts-modal-content">
      <div class="shortcuts-modal-header">
        <h2>⌨️ קיצורי מקלדת</h2>
        <button class="shortcuts-close" onclick="this.closest('.shortcuts-modal').remove()">✕</button>
      </div>
      <div class="shortcuts-list">
        <div class="shortcut-group">
          <h3>ניווט</h3>
          <div class="shortcut-item">
            <span class="shortcut-key">Ctrl+K</span>
            <span class="shortcut-desc">חיפוש</span>
          </div>
          <div class="shortcut-item">
            <span class="shortcut-key">Ctrl+/</span>
            <span class="shortcut-desc">פעולות מהירות</span>
          </div>
          <div class="shortcut-item">
            <span class="shortcut-key">1-5</span>
            <span class="shortcut-desc">ניווט בתפריט</span>
          </div>
        </div>
        <div class="shortcut-group">
          <h3>תמלול</h3>
          <div class="shortcut-item">
            <span class="shortcut-key">Space</span>
            <span class="shortcut-desc">התחל/עצור תמלול</span>
          </div>
          <div class="shortcut-item">
            <span class="shortcut-key">Esc</span>
            <span class="shortcut-desc">בטל תמלול</span>
          </div>
          <div class="shortcut-item">
            <span class="shortcut-key">Ctrl+S</span>
            <span class="shortcut-desc">שמור תמלול</span>
          </div>
          <div class="shortcut-item">
            <span class="shortcut-key">Ctrl+E</span>
            <span class="shortcut-desc">ייצא תמלול</span>
          </div>
        </div>
        <div class="shortcut-group">
          <h3>מצבים</h3>
          <div class="shortcut-item">
            <span class="shortcut-key">Ctrl+F</span>
            <span class="shortcut-desc">מצב מיקוד</span>
          </div>
          <div class="shortcut-item">
            <span class="shortcut-key">?</span>
            <span class="shortcut-desc">עזרה</span>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(shortcutsModal);
  setTimeout(() => shortcutsModal.classList.add("show"), 10);
  shortcutsModal.addEventListener("click", (e) => {
    if (e.target === shortcutsModal) {
      shortcutsModal.remove();
    }
  });
};

const showHelpTips = () => {
  const tips = [
    "💡 טיפ: השתמש ב-Ctrl+K לחיפוש מהיר",
    "💡 טיפ: מצב מיקוד מסתיר אלמנטים מיותרים",
    "💡 טיפ: לחץ על 1-5 לניווט מהיר בתפריט",
    "💡 טיפ: שמור תמלולים עם Ctrl+S",
    "💡 טיפ: השתמש בפעולות מהירות (Ctrl+/) לפעולות נפוצות",
  ];
  const randomTip = tips[Math.floor(Math.random() * tips.length)];
  alert(randomTip);
};

const handleScroll = () => {
  isScrolled.value = window.scrollY > 10;

  // Calculate scroll progress
  const windowHeight = window.innerHeight;
  const documentHeight = document.documentElement.scrollHeight;
  const scrollTop = window.scrollY;
  const scrollableHeight = documentHeight - windowHeight;
  scrollProgress.value =
    scrollableHeight > 0
      ? Math.min(100, (scrollTop / scrollableHeight) * 100)
      : 0;
};

const handleClickOutside = (event) => {
  // Close dropdowns if clicking outside
  if (!event.target.closest(".notifications-wrapper")) {
    showNotificationsDropdown.value = false;
  }
  if (!event.target.closest(".profile-wrapper")) {
    showProfileMenu.value = false;
  }
  if (!event.target.closest(".quick-actions-wrapper")) {
    showQuickActions.value = false;
  }
  if (!event.target.closest(".recent-activity-wrapper")) {
    showRecentActivity.value = false;
  }
};

// Keyboard shortcuts
const handleKeyboardShortcuts = (event) => {
  // Ctrl+K or Cmd+K for search
  if ((event.ctrlKey || event.metaKey) && event.key === "k") {
    event.preventDefault();
    toggleSearch();
    return;
  }

  // Ctrl+/ or Cmd+/ for quick actions
  if ((event.ctrlKey || event.metaKey) && event.key === "/") {
    event.preventDefault();
    toggleQuickActions();
    return;
  }

  // Ctrl+F or Cmd+F for focus mode
  if (
    (event.ctrlKey || event.metaKey) &&
    event.key === "f" &&
    !event.shiftKey
  ) {
    event.preventDefault();
    toggleFocusMode();
    return;
  }

  // Escape to close menus
  if (event.key === "Escape") {
    if (showSearch.value) {
      clearSearch();
    }
    if (showNotificationsDropdown.value) {
      showNotificationsDropdown.value = false;
    }
    if (showProfileMenu.value) {
      showProfileMenu.value = false;
    }
    if (showQuickActions.value) {
      showQuickActions.value = false;
    }
    if (showRecentActivity.value) {
      showRecentActivity.value = false;
    }
    if (isMobileMenuOpen.value) {
      isMobileMenuOpen.value = false;
    }
  }

  // Number keys for quick menu navigation (1-5)
  if (
    event.key >= "1" &&
    event.key <= "5" &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey
  ) {
    const index = parseInt(event.key) - 1;
    if (menuItems[index] && !isMobileMenuOpen.value) {
      handleMenuClick(menuItems[index]);
    }
  }

  // ? for help
  if (event.key === "?" && !event.ctrlKey && !event.metaKey) {
    event.preventDefault();
    showHelpTips();
  }
};

// Update active item based on scroll position
const updateActiveItemOnScroll = () => {
  const scrollY = window.scrollY;
  const windowHeight = window.innerHeight;

  // Check if we're at the top
  if (scrollY < 100) {
    activeItem.value = "home";
    return;
  }

  // Check transcription section
  const transcriptionSection = document.querySelector(
    ".transcription-container"
  );
  if (transcriptionSection) {
    const rect = transcriptionSection.getBoundingClientRect();
    if (rect.top < windowHeight / 2 && rect.bottom > 0) {
      activeItem.value = "transcribe";
      return;
    }
  }
};

// Watch for search query changes
watch(searchQuery, () => {
  // Auto-focus first result if available
  if (searchResults.value.length > 0) {
    // Could add keyboard navigation here
  }
});

// Check if mobile
const checkMobile = () => {
  isMobile.value = window.innerWidth <= 768;
};

// Load theme preference
onMounted(() => {
  const savedTheme = localStorage.getItem("darkMode");
  if (savedTheme === "true") {
    isDarkMode.value = true;
    document.documentElement.classList.add("dark-mode");
  }

  // Load preferences
  const savedFocusMode = localStorage.getItem("focusMode");
  if (savedFocusMode === "true") {
    isFocusMode.value = true;
    document.body.classList.add("focus-mode");
  }

  const savedCompactView = localStorage.getItem("compactView");
  if (savedCompactView === "true") {
    isCompactView.value = true;
    document.body.classList.add("compact-view");
  }

  // Load transcription count from localStorage
  const savedCount = localStorage.getItem("transcriptionCount");
  if (savedCount) {
    transcriptionCount.value = parseInt(savedCount, 10);
  }

  // Update time
  updateTime();
  timeInterval.value = setInterval(updateTime, 1000);

  // Check mobile
  checkMobile();
  window.addEventListener("resize", checkMobile);

  window.addEventListener("scroll", handleScroll);
  window.addEventListener("scroll", updateActiveItemOnScroll);
  document.addEventListener("click", handleClickOutside);
  document.addEventListener("keydown", handleKeyboardShortcuts);

  // Initial active item update
  updateActiveItemOnScroll();
});

onUnmounted(() => {
  if (timeInterval.value) {
    clearInterval(timeInterval.value);
  }
  window.removeEventListener("scroll", handleScroll);
  window.removeEventListener("scroll", updateActiveItemOnScroll);
  document.removeEventListener("click", handleClickOutside);
  document.removeEventListener("keydown", handleKeyboardShortcuts);
  window.removeEventListener("resize", checkMobile);
});
</script>

<style scoped>
/* ===== Navigation Bar Base - עיצוב מרהיב ומתוחכם ===== */
.navigation-bar {
  position: sticky;
  top: 0;
  z-index: var(--z-modal);
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(20px) saturate(150%);
  -webkit-backdrop-filter: blur(20px) saturate(150%);
  border-bottom: 1px solid rgba(255, 255, 255, 0.5);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04),
    inset 0 1px 0 rgba(255, 255, 255, 0.6);
  transition: all var(--transition-base);
  overflow: visible;
  width: 100%;
  max-width: 100vw;
  position: relative;
}

.navigation-bar::after {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(139, 92, 246, 0.4),
    rgba(14, 165, 233, 0.4),
    rgba(236, 72, 153, 0.4),
    rgba(139, 92, 246, 0.4),
    transparent
  );
  background-size: 200% 100%;
  animation: shimmer-border 3s ease-in-out infinite;
  z-index: 1;
}

@keyframes shimmer-border {
  0%,
  100% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
}

.navigation-bar.scrolled {
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.9) 0%,
    rgba(255, 255, 255, 0.95) 50%,
    rgba(255, 255, 255, 0.9) 100%
  );
  backdrop-filter: blur(40px) saturate(200%) brightness(1.08);
  -webkit-backdrop-filter: blur(40px) saturate(200%) brightness(1.08);
  box-shadow: 0 12px 40px rgba(139, 92, 246, 0.12),
    0 6px 20px rgba(14, 165, 233, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9),
    inset 0 -1px 0 rgba(255, 255, 255, 0.4);
  border-bottom: 1px solid rgba(255, 255, 255, 0.8);
}

.navigation-bar.search-focused {
  z-index: calc(var(--z-modal) + 1);
}

/* ===== Progress Indicator - משופר ===== */
.nav-progress {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 4px;
  background: linear-gradient(
    90deg,
    var(--color-primary-500) 0%,
    var(--color-secondary-500) 50%,
    var(--color-accent-500) 100%
  );
  background-size: 200% 100%;
  box-shadow: 0 0 12px rgba(139, 92, 246, 0.6), 0 0 24px rgba(14, 165, 233, 0.4),
    inset 0 1px 0 rgba(255, 255, 255, 0.5);
  transition: width 0.15s cubic-bezier(0.4, 0, 0.2, 1);
  z-index: 2;
  border-radius: 0 0 var(--radius-md) 0;
  animation: progress-shimmer 2s ease-in-out infinite;
}

@keyframes progress-shimmer {
  0%,
  100% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
}

.navigation-bar::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.8),
    rgba(255, 255, 255, 0.9),
    rgba(255, 255, 255, 0.8),
    transparent
  );
  z-index: 1;
  opacity: 0.6;
}

/* ===== Animated Background Orbs - משופרים ===== */
.nav-background {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}

.nav-gradient-orb {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.25;
  animation: float-orb 25s ease-in-out infinite;
  mix-blend-mode: soft-light;
}

.nav-gradient-orb-1 {
  width: 400px;
  height: 400px;
  background: radial-gradient(
    circle,
    rgba(139, 92, 246, 0.6) 0%,
    rgba(139, 92, 246, 0.3) 40%,
    transparent 70%
  );
  top: -200px;
  left: -150px;
  animation-delay: 0s;
}

.nav-gradient-orb-2 {
  width: 300px;
  height: 300px;
  background: radial-gradient(
    circle,
    rgba(14, 165, 233, 0.5) 0%,
    rgba(14, 165, 233, 0.25) 40%,
    transparent 70%
  );
  top: -80px;
  right: 120px;
  animation-delay: 8s;
}

.nav-gradient-orb-3 {
  width: 350px;
  height: 350px;
  background: radial-gradient(
    circle,
    rgba(236, 72, 153, 0.5) 0%,
    rgba(236, 72, 153, 0.25) 40%,
    transparent 70%
  );
  bottom: -120px;
  left: 35%;
  animation-delay: 16s;
}

@keyframes float-orb {
  0%,
  100% {
    transform: translate(0, 0) scale(1) rotate(0deg);
  }
  25% {
    transform: translate(40px, 40px) scale(1.15) rotate(5deg);
  }
  50% {
    transform: translate(-30px, 30px) scale(0.95) rotate(-5deg);
  }
  75% {
    transform: translate(20px, -20px) scale(1.05) rotate(3deg);
  }
}

/* ===== Nav Container ===== */
.nav-container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 10px var(--spacing-lg);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  position: relative;
  z-index: 1;
  overflow: visible;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

/* ===== Enhanced Brand - עיצוב מרהיב ===== */
.nav-brand {
  display: flex;
  align-items: center;
  z-index: 2;
  flex-shrink: 0;
  min-width: 0;
  max-width: 200px;
}

.brand-link {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(255, 255, 255, 0.4);
  border: 1px solid rgba(255, 255, 255, 0.4);
  cursor: pointer;
  padding: 6px 12px;
  border-radius: var(--radius-md);
  transition: all var(--transition-base);
  font-family: var(--font-family-base);
  text-decoration: none;
  font-weight: var(--font-weight-semibold);
  font-size: var(--font-size-sm);
  position: relative;
  overflow: visible;
  white-space: nowrap;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05),
    inset 0 1px 0 rgba(255, 255, 255, 0.6);
}

.brand-link::before {
  content: "";
  position: absolute;
  inset: -2px;
  border-radius: var(--radius-xl);
  padding: 2px;
  background: linear-gradient(
    135deg,
    var(--color-primary-400),
    var(--color-secondary-400),
    var(--color-accent-400)
  );
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  opacity: 0;
  transition: opacity var(--transition-smooth);
  z-index: -1;
}

.brand-link:hover {
  transform: translateY(-1px);
  background: rgba(255, 255, 255, 0.6);
  box-shadow: 0 2px 8px rgba(139, 92, 246, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.8);
}

.brand-link:hover::before {
  opacity: 0.6;
}

.brand-link:hover .brand-icon {
  transform: scale(1.05);
  opacity: 1;
}

.brand-link:active {
  transform: translateY(0) scale(0.98);
}

.brand-link:focus-visible {
  outline: 3px solid var(--color-primary-500);
  outline-offset: 4px;
  border-radius: var(--radius-xl);
  box-shadow: 0 0 0 4px rgba(139, 92, 246, 0.2),
    0 6px 20px rgba(139, 92, 246, 0.3);
}

.brand-icon-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
}

.brand-icon {
  font-size: 20px;
  display: inline-block;
  position: relative;
  z-index: 1;
  transition: all var(--transition-base);
  opacity: 0.85;
}

.brand-glow {
  display: none;
}

.brand-text {
  position: relative;
  font-weight: var(--font-weight-bold);
  letter-spacing: -0.02em;
}

.brand-text-main {
  background: linear-gradient(
    135deg,
    var(--color-primary-600) 0%,
    var(--color-secondary-600) 50%,
    var(--color-accent-600) 100%
  );
  background-size: 200% 200%;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  position: relative;
  display: inline-block;
  animation: brand-text-gradient 4s ease infinite;
  filter: drop-shadow(0 1px 2px rgba(139, 92, 246, 0.3));
}

@keyframes brand-text-gradient {
  0%,
  100% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
}

.brand-text-shine {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(
    90deg,
    transparent 0%,
    transparent 40%,
    rgba(255, 255, 255, 0.7) 50%,
    transparent 60%,
    transparent 100%
  );
  background-size: 200% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  animation: shine-sweep 3s ease-in-out infinite;
  pointer-events: none;
}

/* Removed unused keyframes - using brand-glow-pulse instead */

@keyframes shine-sweep {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(100%);
  }
}

/* ===== Search Bar ===== */
.nav-search-wrapper {
  position: relative;
  flex: 1 1 auto;
  max-width: 400px;
  min-width: 0;
  margin: 0 var(--spacing-sm);
  z-index: 2;
}

.nav-search {
  position: relative;
  display: flex;
  align-items: center;
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.5) 0%,
    rgba(255, 255, 255, 0.6) 100%
  );
  border: 2px solid rgba(255, 255, 255, 0.5);
  border-radius: var(--radius-full);
  padding: var(--spacing-xs) var(--spacing-md);
  transition: all var(--transition-smooth);
  backdrop-filter: blur(15px) saturate(180%);
  -webkit-backdrop-filter: blur(15px) saturate(180%);
  box-shadow: 0 2px 8px rgba(139, 92, 246, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

.nav-search::before {
  content: "";
  position: absolute;
  inset: -2px;
  border-radius: var(--radius-full);
  padding: 2px;
  background: linear-gradient(
    135deg,
    var(--color-primary-400),
    var(--color-secondary-400),
    var(--color-accent-400)
  );
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  opacity: 0;
  transition: opacity var(--transition-smooth);
  z-index: -1;
}

.nav-search:focus-within {
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.8) 0%,
    rgba(255, 255, 255, 0.9) 100%
  );
  border-color: rgba(139, 92, 246, 0.6);
  box-shadow: 0 6px 24px rgba(139, 92, 246, 0.25),
    0 3px 12px rgba(14, 165, 233, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.95),
    0 0 0 3px rgba(139, 92, 246, 0.1);
  transform: translateY(-2px) scale(1.01);
}

.nav-search:focus-within::before {
  opacity: 0.6;
}

.search-icon {
  font-size: 18px;
  margin-left: var(--spacing-md);
  opacity: 0.7;
  transition: all var(--transition-base);
}

.nav-search:focus-within .search-icon {
  opacity: 1;
}

.search-input {
  flex: 1;
  border: none;
  background: transparent;
  outline: none;
  font-family: var(--font-family-base);
  font-size: var(--font-size-xs);
  color: var(--color-gray-800);
  padding: var(--spacing-xs);
  min-width: 0;
  direction: rtl;
}

.search-input::placeholder {
  color: var(--color-gray-500);
  opacity: 0.7;
}

.search-clear {
  background: none;
  border: none;
  cursor: pointer;
  padding: var(--spacing-xs);
  margin-right: var(--spacing-xs);
  border-radius: var(--radius-sm);
  color: var(--color-gray-600);
  font-size: var(--font-size-sm);
  transition: all var(--transition-base);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
}

.search-clear:hover {
  background: rgba(0, 0, 0, 0.1);
  color: var(--color-gray-800);
}

.search-results {
  position: absolute;
  top: calc(100% + var(--spacing-sm));
  left: 0;
  right: 0;
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.95) 0%,
    rgba(255, 255, 255, 0.98) 100%
  );
  backdrop-filter: blur(30px) saturate(180%);
  -webkit-backdrop-filter: blur(30px) saturate(180%);
  border: 1.5px solid rgba(255, 255, 255, 0.7);
  border-radius: var(--radius-xl);
  box-shadow: 0 12px 40px rgba(139, 92, 246, 0.15),
    0 6px 20px rgba(14, 165, 233, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.9);
  max-height: 400px;
  overflow-y: auto;
  z-index: var(--z-tooltip);
  margin-top: var(--spacing-xs);
}

.search-results::-webkit-scrollbar {
  width: 4px;
}

.search-results::-webkit-scrollbar-track {
  background: transparent;
}

.search-results::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.1);
  border-radius: var(--radius-sm);
}

.search-results::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.15);
}

.search-result-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  cursor: pointer;
  transition: all var(--transition-base);
  border-bottom: 1px solid var(--glass-border-light);
}

.search-result-item:last-child {
  border-bottom: none;
}

.search-result-item:hover {
  background: linear-gradient(
    135deg,
    rgba(139, 92, 246, 0.1) 0%,
    rgba(14, 165, 233, 0.1) 100%
  );
  transform: translateX(-6px);
  box-shadow: 0 2px 8px rgba(139, 92, 246, 0.15),
    inset 0 1px 0 rgba(255, 255, 255, 0.8);
}

.result-icon {
  font-size: var(--font-size-xl);
  flex-shrink: 0;
  filter: drop-shadow(0 2px 4px rgba(139, 92, 246, 0.3));
  transition: all var(--transition-smooth);
}

.search-result-item:hover .result-icon {
  transform: scale(1.15) rotate(5deg);
  filter: drop-shadow(0 4px 8px rgba(139, 92, 246, 0.5));
}

.result-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  text-align: right;
}

.result-title {
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-800);
  font-size: var(--font-size-sm);
}

.result-description {
  font-size: var(--font-size-xs);
  color: var(--color-gray-500);
}

.search-results-enter-active,
.search-results-leave-active {
  transition: all var(--transition-smooth);
}

.search-results-enter-from,
.search-results-leave-to {
  opacity: 0;
  transform: translateY(-10px) scale(0.95);
}

/* ===== Enhanced Desktop Menu ===== */
.nav-menu {
  display: flex;
  align-items: center;
  gap: 6px;
  list-style: none;
  margin: 0;
  padding: 0;
  flex: 1 1 auto;
  justify-content: center;
  min-width: 0;
  max-width: 100%;
  overflow: visible;
  position: relative;
  flex-wrap: wrap;
}

.nav-menu li {
  position: relative;
  overflow: visible;
}

.nav-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  background: rgba(255, 255, 255, 0.4);
  border: 1px solid rgba(255, 255, 255, 0.4);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-base);
  font-family: var(--font-family-base);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-gray-700);
  position: relative;
  overflow: visible;
  animation: fade-in-up 0.5s ease-out calc(var(--item-index, 0) * 0.1s) both;
  flex-shrink: 0;
  white-space: nowrap;
  max-width: fit-content;
  box-sizing: border-box;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05),
    inset 0 1px 0 rgba(255, 255, 255, 0.6);
}

.nav-item-background {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(
    135deg,
    rgba(139, 92, 246, 0.15) 0%,
    rgba(14, 165, 233, 0.15) 50%,
    rgba(236, 72, 153, 0.15) 100%
  );
  opacity: 0;
  transition: opacity var(--transition-smooth);
  border-radius: var(--radius-full);
  overflow: hidden;
}

.nav-item:hover .nav-item-background {
  opacity: 1;
}

.nav-item-ripple {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.4);
  width: 0;
  height: 0;
  opacity: 0;
  pointer-events: none;
}

.nav-item:active .nav-item-ripple {
  animation: ripple 0.6s ease-out;
}

@keyframes ripple {
  0% {
    width: 0;
    height: 0;
    opacity: 1;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
  }
  100% {
    width: 300px;
    height: 300px;
    opacity: 0;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
  }
}

@keyframes fade-in-up {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.nav-item::before {
  content: "";
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.6),
    rgba(255, 255, 255, 0.8),
    rgba(255, 255, 255, 0.6),
    transparent
  );
  transition: left 0.8s cubic-bezier(0.4, 0, 0.2, 1);
  z-index: 0;
}

.nav-item:hover::before {
  left: 100%;
}

.nav-item:hover {
  background: rgba(255, 255, 255, 0.6);
  color: var(--color-gray-900);
  transform: translateY(-1px);
  border-color: rgba(139, 92, 246, 0.3);
  box-shadow: 0 2px 8px rgba(139, 92, 246, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.8);
}

.nav-item:focus-visible {
  outline: 2px solid var(--color-primary-500);
  outline-offset: 2px;
  border-radius: var(--radius-full);
}

.nav-item.active {
  background: var(--color-primary-500);
  color: var(--color-white);
  border-color: rgba(255, 255, 255, 0.2);
  box-shadow: 0 2px 8px rgba(139, 92, 246, 0.25),
    inset 0 1px 0 rgba(255, 255, 255, 0.2);
  transform: translateY(-1px);
  font-weight: var(--font-weight-semibold);
}

.nav-item.active::after {
  display: none;
}

.nav-item.active .nav-icon {
  opacity: 1;
  transform: scale(1.05);
}

.nav-item.active .nav-item-background {
  opacity: 0;
}

.nav-icon-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.nav-icon {
  font-size: 18px;
  display: flex;
  align-items: center;
  position: relative;
  z-index: 1;
  transition: all var(--transition-base);
  opacity: 0.8;
}

.nav-icon-glow {
  display: none;
}

.nav-item:hover .nav-icon {
  transform: scale(1.05);
  opacity: 1;
}

.nav-label {
  white-space: nowrap;
  position: relative;
  z-index: 1;
}

.nav-badge {
  position: absolute;
  top: -4px;
  left: -4px;
  background: linear-gradient(
    135deg,
    var(--color-accent-500) 0%,
    var(--color-accent-600) 50%,
    var(--color-primary-600) 100%
  );
  color: white;
  font-size: 10px;
  font-weight: var(--font-weight-extrabold);
  padding: 2px 6px;
  border-radius: var(--radius-full);
  box-shadow: 0 3px 12px rgba(236, 72, 153, 0.5),
    0 1px 4px rgba(236, 72, 153, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.3);
  animation: pulse-badge 2s ease-in-out infinite;
  z-index: 10;
  border: 1.5px solid rgba(255, 255, 255, 0.4);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  white-space: nowrap;
}

.nav-item.has-badge::before {
  left: 8px;
}

@keyframes pulse-badge {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
}

/* ===== Right Side Actions ===== */
.nav-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  z-index: 2;
  flex-shrink: 0;
  min-width: 0;
  position: relative;
  overflow: visible;
  margin-left: var(--spacing-xs);
}

.action-btn {
  position: relative;
  width: 36px;
  height: 36px;
  min-width: 36px;
  min-height: 36px;
  border-radius: var(--radius-md);
  border: 1px solid rgba(255, 255, 255, 0.4);
  background: rgba(255, 255, 255, 0.4);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all var(--transition-base);
  overflow: visible;
  box-sizing: border-box;
  flex-shrink: 0;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05),
    inset 0 1px 0 rgba(255, 255, 255, 0.6);
}

.action-btn::before {
  content: "";
  position: absolute;
  inset: -1px;
  border-radius: var(--radius-md);
  padding: 1px;
  background: linear-gradient(
    135deg,
    rgba(139, 92, 246, 0.3),
    rgba(14, 165, 233, 0.3)
  );
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  opacity: 0;
  transition: opacity var(--transition-base);
  z-index: -1;
}

.action-btn:hover {
  background: rgba(255, 255, 255, 0.6);
  transform: translateY(-1px);
  border-color: rgba(139, 92, 246, 0.3);
  box-shadow: 0 2px 8px rgba(139, 92, 246, 0.15),
    inset 0 1px 0 rgba(255, 255, 255, 0.8);
}

.action-btn:hover::before {
  opacity: 0.4;
}

.action-btn:active {
  transform: translateY(-1px) scale(0.98);
}

.action-btn.active {
  background: var(--color-primary-500);
  border-color: rgba(255, 255, 255, 0.2);
  box-shadow: 0 2px 8px rgba(139, 92, 246, 0.25),
    inset 0 1px 0 rgba(255, 255, 255, 0.2);
  transform: translateY(-1px);
}

.action-btn.active::before {
  opacity: 0;
}

.action-btn.active .action-icon {
  opacity: 1;
}

.search-toggle.active {
  background: linear-gradient(
    135deg,
    var(--color-primary-500) 0%,
    var(--color-primary-600) 50%,
    var(--color-primary-700) 100%
  );
  border-color: rgba(255, 255, 255, 0.4);
}

.action-icon {
  font-size: 18px;
  position: relative;
  z-index: 1;
  transition: all var(--transition-base);
  display: inline-block;
  opacity: 0.75;
}

.action-btn:hover .action-icon {
  transform: scale(1.05);
  opacity: 1;
}

.action-glow {
  display: none;
}

.action-btn:focus-visible {
  outline: 3px solid var(--color-primary-500);
  outline-offset: 3px;
  box-shadow: 0 0 0 4px rgba(139, 92, 246, 0.2),
    0 6px 20px rgba(139, 92, 246, 0.3);
}

.action-btn:active {
  transform: translateY(-1px) scale(0.98);
}

/* ===== Time Display - משופר ===== */
.time-display {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--spacing-sm) var(--spacing-md);
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.4) 0%,
    rgba(255, 255, 255, 0.5) 100%
  );
  border-radius: var(--radius-lg);
  border: 1.5px solid rgba(255, 255, 255, 0.6);
  min-width: 80px;
  transition: all var(--transition-smooth);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  box-shadow: 0 2px 8px rgba(139, 92, 246, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

.time-display:hover {
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.6) 0%,
    rgba(255, 255, 255, 0.7) 100%
  );
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(139, 92, 246, 0.15),
    inset 0 1px 0 rgba(255, 255, 255, 0.95);
}

.time-text {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  background: linear-gradient(
    135deg,
    var(--color-gray-800) 0%,
    var(--color-primary-700) 100%
  );
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  line-height: 1.2;
  letter-spacing: -0.02em;
}

.date-text {
  font-size: var(--font-size-xs);
  color: var(--color-gray-600);
  line-height: 1.2;
  font-weight: var(--font-weight-medium);
}

/* ===== Quick Actions ===== */
.quick-actions-wrapper {
  position: relative;
  z-index: var(--z-tooltip);
  display: inline-block;
}

.quick-actions-dropdown {
  position: absolute;
  top: calc(100% + var(--spacing-sm));
  right: 0;
  min-width: 320px;
  max-width: calc(100vw - var(--spacing-xl) * 2);
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.95) 0%,
    rgba(255, 255, 255, 0.98) 100%
  );
  backdrop-filter: blur(30px) saturate(180%);
  -webkit-backdrop-filter: blur(30px) saturate(180%);
  border: 1.5px solid rgba(255, 255, 255, 0.7);
  border-radius: var(--radius-xl);
  box-shadow: 0 12px 40px rgba(139, 92, 246, 0.15),
    0 6px 20px rgba(14, 165, 233, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.9);
  z-index: var(--z-tooltip);
  overflow: hidden;
  pointer-events: auto;
  box-sizing: border-box;
}

.quick-actions-header {
  padding: var(--spacing-md);
  border-bottom: 1px solid var(--glass-border-light);
  background: rgba(255, 255, 255, 0.1);
}

.quick-actions-header h3 {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-gray-800);
}

.quick-actions-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--spacing-xs);
  padding: var(--spacing-sm);
}

.quick-action-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-md);
  background: rgba(255, 255, 255, 0.2);
  border: 2px solid transparent;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-base);
  text-align: right;
  font-family: var(--font-family-base);
}

.quick-action-item:hover {
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.6) 0%,
    rgba(255, 255, 255, 0.8) 100%
  );
  border-color: rgba(139, 92, 246, 0.5);
  transform: translateX(-6px) translateY(-3px);
  box-shadow: 0 6px 20px rgba(139, 92, 246, 0.2),
    0 3px 10px rgba(14, 165, 233, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

.quick-action-item.highlight {
  background: linear-gradient(
    135deg,
    var(--color-primary-500) 0%,
    var(--color-primary-600) 50%,
    var(--color-primary-700) 100%
  );
  color: var(--color-white);
  border-color: rgba(255, 255, 255, 0.3);
  box-shadow: 0 4px 16px rgba(139, 92, 246, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.2);
}

.quick-action-item.highlight:hover {
  background: linear-gradient(
    135deg,
    var(--color-primary-400) 0%,
    var(--color-primary-500) 50%,
    var(--color-primary-600) 100%
  );
  box-shadow: 0 6px 24px rgba(139, 92, 246, 0.4),
    inset 0 1px 0 rgba(255, 255, 255, 0.3);
  transform: translateX(-6px) translateY(-3px) scale(1.02);
}

.quick-action-icon {
  font-size: var(--font-size-xl);
  flex-shrink: 0;
}

.quick-action-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.quick-action-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: inherit;
}

.quick-action-shortcut {
  font-size: var(--font-size-xs);
  color: var(--color-gray-500);
  font-family: var(--font-family-mono);
  background: rgba(0, 0, 0, 0.1);
  padding: 2px 6px;
  border-radius: var(--radius-sm);
}

.quick-action-item.highlight .quick-action-shortcut {
  color: rgba(255, 255, 255, 0.9);
  background: rgba(0, 0, 0, 0.2);
}

.quick-actions-dropdown-enter-active,
.quick-actions-dropdown-leave-active {
  transition: all var(--transition-smooth);
}

.quick-actions-dropdown-enter-from,
.quick-actions-dropdown-leave-to {
  opacity: 0;
  transform: translateY(-10px) scale(0.95);
}

/* ===== Recent Activity ===== */
.recent-activity-wrapper {
  position: relative;
  z-index: var(--z-tooltip);
  display: inline-block;
}

.recent-activity-dropdown {
  position: absolute;
  top: calc(100% + var(--spacing-sm));
  right: 0;
  min-width: 300px;
  max-width: calc(100vw - var(--spacing-xl) * 2);
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.95) 0%,
    rgba(255, 255, 255, 0.98) 100%
  );
  backdrop-filter: blur(30px) saturate(180%);
  -webkit-backdrop-filter: blur(30px) saturate(180%);
  border: 1.5px solid rgba(255, 255, 255, 0.7);
  border-radius: var(--radius-xl);
  box-shadow: 0 12px 40px rgba(139, 92, 246, 0.15),
    0 6px 20px rgba(14, 165, 233, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.9);
  z-index: var(--z-tooltip);
  overflow: hidden;
  pointer-events: auto;
  box-sizing: border-box;
}

.recent-activity-header {
  padding: var(--spacing-md);
  border-bottom: 1px solid var(--glass-border-light);
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(255, 255, 255, 0.1);
}

.recent-activity-header h3 {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-gray-800);
}

.recent-activity-list {
  max-height: 400px;
  overflow-y: auto;
  overflow-x: hidden;
}

.recent-activity-list::-webkit-scrollbar {
  width: 4px;
}

.recent-activity-list::-webkit-scrollbar-track {
  background: transparent;
  border-radius: var(--radius-sm);
}

.recent-activity-list::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.1);
  border-radius: var(--radius-sm);
}

.recent-activity-list::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.15);
}

.activity-item {
  display: flex;
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  border-bottom: 1px solid var(--glass-border-light);
  transition: background var(--transition-base);
  cursor: pointer;
  min-width: 0;
  overflow: hidden;
}

.activity-item:hover {
  background: rgba(255, 255, 255, 0.4);
  transform: translateX(-2px);
}

.activity-item:last-child {
  border-bottom: none;
}

.activity-icon {
  font-size: var(--font-size-xl);
  flex-shrink: 0;
}

.activity-content {
  flex: 1;
}

.activity-title {
  margin: 0 0 var(--spacing-xs) 0;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-800);
  white-space: normal;
  word-wrap: break-word;
}

.activity-time {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-gray-500);
}

.no-activity {
  padding: var(--spacing-xl);
  text-align: center;
  color: var(--color-gray-500);
  font-size: var(--font-size-sm);
}

.recent-activity-dropdown-enter-active,
.recent-activity-dropdown-leave-active {
  transition: all var(--transition-smooth);
}

.recent-activity-dropdown-enter-from,
.recent-activity-dropdown-leave-to {
  opacity: 0;
  transform: translateY(-10px) scale(0.95);
}

/* ===== Shortcuts Modal ===== */
:global(.shortcuts-modal) {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  z-index: var(--z-modal);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-xl);
  opacity: 0;
  transition: opacity var(--transition-smooth);
}

:global(.shortcuts-modal.show) {
  opacity: 1;
}

:global(.shortcuts-modal-content) {
  background: var(--glass-bg-light);
  backdrop-filter: var(--glass-blur);
  -webkit-backdrop-filter: var(--glass-blur);
  border: 1px solid var(--glass-border-light);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-2xl);
  max-width: 600px;
  width: 100%;
  max-height: 80vh;
  overflow-y: auto;
  transform: scale(0.9);
  transition: transform var(--transition-smooth);
}

:global(.shortcuts-modal.show .shortcuts-modal-content) {
  transform: scale(1);
}

:global(.shortcuts-modal-header) {
  padding: var(--spacing-xl);
  border-bottom: 1px solid var(--glass-border-light);
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(255, 255, 255, 0.1);
}

:global(.shortcuts-modal-header h2) {
  margin: 0;
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-gray-800);
}

:global(.shortcuts-close) {
  background: none;
  border: none;
  font-size: var(--font-size-xl);
  color: var(--color-gray-600);
  cursor: pointer;
  padding: var(--spacing-xs);
  border-radius: var(--radius-sm);
  transition: all var(--transition-base);
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
}

:global(.shortcuts-close:hover) {
  background: rgba(0, 0, 0, 0.1);
  color: var(--color-gray-800);
}

:global(.shortcuts-list) {
  padding: var(--spacing-xl);
}

:global(.shortcut-group) {
  margin-bottom: var(--spacing-xl);
}

:global(.shortcut-group:last-child) {
  margin-bottom: 0;
}

:global(.shortcut-group h3) {
  margin: 0 0 var(--spacing-md) 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-700);
}

:global(.shortcut-item) {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--spacing-md);
  margin-bottom: var(--spacing-xs);
  background: rgba(255, 255, 255, 0.2);
  border-radius: var(--radius-md);
  transition: all var(--transition-base);
}

:global(.shortcut-item:hover) {
  background: rgba(255, 255, 255, 0.4);
  transform: translateX(-4px);
}

:global(.shortcut-key) {
  font-family: var(--font-family-mono);
  font-size: var(--font-size-sm);
  background: rgba(0, 0, 0, 0.1);
  padding: var(--spacing-xs) var(--spacing-sm);
  border-radius: var(--radius-sm);
  color: var(--color-gray-800);
  font-weight: var(--font-weight-semibold);
  min-width: 80px;
  text-align: center;
}

:global(.shortcut-desc) {
  font-size: var(--font-size-sm);
  color: var(--color-gray-700);
  text-align: right;
  flex: 1;
  margin-right: var(--spacing-md);
}

/* ===== Focus Mode Styles ===== */
:global(body.focus-mode) {
  --glass-bg-light: rgba(233, 213, 255, 0.15);
}

:global(body.focus-mode .navigation-bar) {
  backdrop-filter: blur(40px) saturate(180%);
  -webkit-backdrop-filter: blur(40px) saturate(180%);
}

:global(body.focus-mode .nav-item:not(.active)) {
  opacity: 0.6;
}

:global(body.focus-mode .action-btn:not(.active):not(:hover)) {
  opacity: 0.7;
}

/* ===== Compact View Styles ===== */
:global(body.compact-view .navigation-bar) {
  padding: var(--spacing-xs) 0;
}

:global(body.compact-view .nav-item) {
  padding: var(--spacing-xs) var(--spacing-sm);
  font-size: var(--font-size-xs);
}

:global(body.compact-view .action-btn) {
  width: 32px;
  height: 32px;
  min-width: 32px;
  min-height: 32px;
}

.action-badge {
  position: absolute;
  top: -8px;
  right: -8px;
  background: linear-gradient(
    135deg,
    var(--color-accent-500) 0%,
    var(--color-accent-600) 50%,
    var(--color-primary-600) 100%
  );
  color: white;
  font-size: 10px;
  font-weight: var(--font-weight-extrabold);
  min-width: 20px;
  height: 20px;
  border-radius: var(--radius-full);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 5px;
  box-shadow: 0 3px 12px rgba(236, 72, 153, 0.5),
    0 1px 4px rgba(236, 72, 153, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.3);
  z-index: 2;
  border: 1.5px solid rgba(255, 255, 255, 0.4);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.notifications-btn.has-notifications .notification-pulse {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 100%;
  height: 100%;
  border-radius: var(--radius-lg);
  background: rgba(236, 72, 153, 0.3);
  animation: pulse-notification 2s ease-in-out infinite;
  z-index: 0;
}

@keyframes pulse-notification {
  0%,
  100% {
    opacity: 0.5;
    transform: translate(-50%, -50%) scale(1);
  }
  50% {
    opacity: 0.8;
    transform: translate(-50%, -50%) scale(1.1);
  }
}

/* ===== Dropdowns ===== */
.notifications-wrapper,
.profile-wrapper {
  position: relative;
  z-index: var(--z-tooltip);
  display: inline-block;
}

.notifications-dropdown,
.profile-dropdown {
  position: absolute;
  top: calc(100% + var(--spacing-sm));
  right: 0;
  min-width: 300px;
  max-width: calc(100vw - var(--spacing-xl) * 2);
  width: max-content;
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.95) 0%,
    rgba(255, 255, 255, 0.98) 100%
  );
  backdrop-filter: blur(30px) saturate(180%);
  -webkit-backdrop-filter: blur(30px) saturate(180%);
  border: 1.5px solid rgba(255, 255, 255, 0.7);
  border-radius: var(--radius-xl);
  box-shadow: 0 12px 40px rgba(139, 92, 246, 0.15),
    0 6px 20px rgba(14, 165, 233, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.9);
  z-index: var(--z-tooltip);
  overflow: hidden;
  pointer-events: auto;
  box-sizing: border-box;
}

.notifications-dropdown {
  max-width: min(400px, calc(100vw - var(--spacing-xl) * 2));
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.95) 0%,
    rgba(255, 255, 255, 0.98) 100%
  );
  backdrop-filter: blur(30px) saturate(180%);
  -webkit-backdrop-filter: blur(30px) saturate(180%);
  border: 1.5px solid rgba(255, 255, 255, 0.7);
  border-radius: var(--radius-xl);
  box-shadow: 0 12px 40px rgba(139, 92, 246, 0.15),
    0 6px 20px rgba(14, 165, 233, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

.notifications-header,
.profile-header {
  padding: var(--spacing-md);
  border-bottom: 1px solid var(--glass-border-light);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.notifications-header h3 {
  margin: 0;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  color: var(--color-gray-800);
}

.clear-btn {
  background: none;
  border: none;
  color: var(--color-primary-600);
  cursor: pointer;
  font-size: var(--font-size-sm);
  padding: var(--spacing-xs) var(--spacing-sm);
  border-radius: var(--radius-sm);
  transition: all var(--transition-base);
}

.clear-btn:hover {
  background: rgba(249, 115, 22, 0.15);
  color: var(--color-primary-700);
}

.clear-btn:focus-visible {
  outline: 2px solid var(--color-primary-500);
  outline-offset: 2px;
  border-radius: var(--radius-sm);
}

.notifications-list {
  max-height: 400px;
  overflow-y: auto;
  overflow-x: hidden;
}

.notifications-list::-webkit-scrollbar {
  width: 4px;
}

.notifications-list::-webkit-scrollbar-track {
  background: transparent;
  border-radius: var(--radius-sm);
}

.notifications-list::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.1);
  border-radius: var(--radius-sm);
}

.notifications-list::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.15);
}

.notification-item {
  display: flex;
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  border-bottom: 1px solid var(--glass-border-light);
  transition: background var(--transition-base);
  cursor: pointer;
  min-width: 0;
  overflow: hidden;
}

.notification-item:hover {
  background: rgba(255, 255, 255, 0.4);
  transform: translateX(-2px);
}

.notification-item:focus-visible {
  outline: 2px solid var(--color-primary-500);
  outline-offset: 2px;
}

.notification-item:last-child {
  border-bottom: none;
}

.notification-icon {
  font-size: var(--font-size-xl);
  flex-shrink: 0;
}

.notification-content {
  flex: 1;
}

.notification-title {
  margin: 0 0 var(--spacing-xs) 0;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-800);
  white-space: normal;
  word-wrap: break-word;
  overflow-wrap: break-word;
  max-width: 100%;
}

.notification-time {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-gray-500);
}

.no-notifications {
  padding: var(--spacing-xl);
  text-align: center;
  color: var(--color-gray-500);
  font-size: var(--font-size-sm);
}

.profile-info {
  display: flex;
  gap: var(--spacing-md);
  align-items: center;
}

.profile-avatar-large {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--gradient-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-2xl);
  box-shadow: var(--shadow-md);
}

.profile-name {
  margin: 0;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-gray-800);
}

.profile-email {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-gray-500);
}

.profile-menu-items {
  padding: var(--spacing-sm);
  max-width: 100%;
  overflow: hidden;
}

.profile-menu-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-md);
  background: none;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  text-align: right;
  font-family: var(--font-family-base);
  font-size: var(--font-size-sm);
  color: var(--color-gray-700);
  transition: all var(--transition-base);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  box-sizing: border-box;
}

.profile-menu-item:hover {
  background: rgba(255, 255, 255, 0.4);
  transform: translateX(-4px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.profile-menu-item:focus-visible {
  outline: 2px solid var(--color-primary-500);
  outline-offset: 2px;
}

.profile-menu-item:active {
  transform: translateX(-2px);
}

.profile-menu-item.danger {
  color: var(--color-error);
}

.profile-menu-item.danger:hover {
  background: rgba(239, 68, 68, 0.1);
}

.profile-menu-divider {
  height: 1px;
  background: var(--glass-border-light);
  margin: var(--spacing-sm) 0;
}

.profile-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--gradient-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-lg);
  box-shadow: var(--shadow-sm);
  position: relative;
  z-index: 1;
}

/* ===== Mobile Menu Toggle ===== */
.mobile-menu-toggle {
  display: none;
  background: transparent;
  border: none;
  cursor: pointer;
  padding: var(--spacing-sm);
  border-radius: var(--radius-md);
  transition: all var(--transition-base);
  width: 40px;
  height: 40px;
  justify-content: center;
  align-items: center;
  position: relative;
  z-index: 2;
}

.mobile-menu-toggle:hover {
  background: rgba(255, 255, 255, 0.4);
  transform: scale(1.05);
}

.mobile-menu-toggle:active {
  transform: scale(0.95);
}

.mobile-menu-toggle:focus-visible {
  outline: 2px solid var(--color-primary-500);
  outline-offset: 2px;
}

.hamburger-container {
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: 24px;
}

.hamburger-line {
  width: 24px;
  height: 3px;
  background: var(--color-gray-800);
  border-radius: var(--radius-full);
  transition: all var(--transition-smooth);
  transform-origin: center;
}

.hamburger-line.active:nth-child(1) {
  transform: rotate(45deg) translateY(8px);
}

.hamburger-line.active:nth-child(2) {
  opacity: 0;
}

.hamburger-line.active:nth-child(3) {
  transform: rotate(-45deg) translateY(-8px);
}

/* ===== Enhanced Mobile Menu ===== */
.mobile-menu {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: var(--glass-bg-light);
  backdrop-filter: var(--glass-blur);
  -webkit-backdrop-filter: var(--glass-blur);
  border-top: 1px solid var(--glass-border-light);
  box-shadow: var(--shadow-xl);
  max-height: calc(100vh - 80px);
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  width: 100%;
  box-sizing: border-box;
}

.mobile-menu::-webkit-scrollbar {
  width: 4px;
}

.mobile-menu::-webkit-scrollbar-track {
  background: transparent;
}

.mobile-menu::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.1);
  border-radius: var(--radius-sm);
}

.mobile-menu::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.15);
}

.mobile-menu-header {
  padding: var(--spacing-lg);
  border-bottom: 1px solid var(--glass-border-light);
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(255, 255, 255, 0.2);
}

.mobile-profile {
  display: flex;
  gap: var(--spacing-md);
  align-items: center;
}

.mobile-profile-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--gradient-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-2xl);
  box-shadow: var(--shadow-md);
}

.mobile-profile-name {
  margin: 0;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-gray-800);
}

.mobile-profile-status {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-success);
}

.mobile-close-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
  border: none;
  font-size: var(--font-size-xl);
  color: var(--color-gray-700);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all var(--transition-base);
}

.mobile-close-btn:hover {
  background: rgba(255, 255, 255, 0.5);
  transform: rotate(90deg) scale(1.1);
}

.mobile-close-btn:active {
  transform: rotate(90deg) scale(0.9);
}

.mobile-close-btn:focus-visible {
  outline: 2px solid var(--color-primary-500);
  outline-offset: 2px;
}

.mobile-menu-content {
  padding: var(--spacing-md);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.mobile-menu-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-lg);
  background: rgba(255, 255, 255, 0.2);
  border: 2px solid transparent;
  border-radius: var(--radius-lg);
  cursor: pointer;
  transition: all var(--transition-smooth);
  font-family: var(--font-family-base);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-700);
  width: 100%;
  text-align: right;
  position: relative;
  overflow: hidden;
  animation: slide-in-right 0.3s ease-out calc(var(--item-index, 0) * 0.05s)
    both;
}

@keyframes slide-in-right {
  from {
    opacity: 0;
    transform: translateX(20px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.mobile-menu-icon-wrapper {
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.mobile-menu-icon {
  font-size: var(--font-size-xl);
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.1));
}

.mobile-menu-label {
  flex: 1;
  text-align: right;
}

.mobile-menu-badge {
  background: var(--gradient-accent);
  color: white;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  padding: 2px 8px;
  border-radius: var(--radius-full);
  box-shadow: 0 2px 8px rgba(236, 72, 153, 0.4);
}

.mobile-menu-item:hover {
  background: rgba(255, 255, 255, 0.4);
  transform: translateX(-4px);
  border-color: var(--glass-border-light);
}

.mobile-menu-item.active {
  background: var(--gradient-primary);
  color: var(--color-white);
  border-color: rgba(249, 115, 22, 0.4);
  box-shadow: var(--shadow-glow-primary), var(--shadow-sm);
  font-weight: var(--font-weight-semibold);
}

.mobile-menu-item.active .mobile-menu-icon {
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2)) brightness(1.1);
}

.mobile-menu-item:focus-visible {
  outline: 2px solid var(--color-primary-500);
  outline-offset: 2px;
}

.mobile-menu-footer {
  padding: var(--spacing-md);
  border-top: 1px solid var(--glass-border-light);
  display: flex;
  gap: var(--spacing-sm);
  background: rgba(255, 255, 255, 0.1);
}

.mobile-action-btn {
  flex: 1;
  padding: var(--spacing-md);
  background: rgba(255, 255, 255, 0.2);
  border: 2px solid transparent;
  border-radius: var(--radius-lg);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-sm);
  font-family: var(--font-family-base);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-gray-700);
  transition: all var(--transition-base);
}

.mobile-action-btn:hover {
  background: rgba(255, 255, 255, 0.4);
  border-color: var(--glass-border-light);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.mobile-action-btn:active {
  transform: translateY(0);
}

.mobile-action-btn:focus-visible {
  outline: 2px solid var(--color-primary-500);
  outline-offset: 2px;
}

/* ===== Dropdown Transitions ===== */
.notifications-dropdown-enter-active,
.notifications-dropdown-leave-active,
.profile-dropdown-enter-active,
.profile-dropdown-leave-active {
  transition: all var(--transition-smooth);
}

.notifications-dropdown-enter-from,
.notifications-dropdown-leave-to {
  opacity: 0;
  transform: translateY(-10px) scale(0.95);
}

.profile-dropdown-enter-from,
.profile-dropdown-leave-to {
  opacity: 0;
  transform: translateY(-10px) scale(0.95);
}

/* ===== Mobile Menu Transition ===== */
.mobile-menu-enter-active,
.mobile-menu-leave-active {
  transition: all var(--transition-smooth);
}

.mobile-menu-enter-from {
  opacity: 0;
  transform: translateY(-20px);
}

.mobile-menu-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}

/* ===== Responsive Design ===== */
@media (max-width: 1200px) {
  .nav-container {
    padding: var(--spacing-xs) var(--spacing-md);
    gap: var(--spacing-xs);
  }

  .nav-menu {
    gap: 6px;
    flex-shrink: 1;
    min-width: 0;
  }

  .nav-item {
    padding: 6px 12px;
    font-size: var(--font-size-xs);
  }
}

@media (max-width: 1024px) {
  .nav-search-wrapper {
    max-width: 250px;
    margin: 0 var(--spacing-xs);
    flex-shrink: 1;
    min-width: 0;
  }

  .nav-menu {
    gap: 6px;
    overflow: visible;
    flex-wrap: wrap;
    justify-content: center;
    flex: 0 1 auto;
    min-width: 0;
    max-width: 100%;
  }

  .nav-item {
    padding: 6px 12px;
    font-size: var(--font-size-xs);
    flex-shrink: 0;
  }

  .nav-label {
    display: none;
  }

  .nav-container {
    padding: var(--spacing-xs) var(--spacing-md);
    gap: var(--spacing-xs);
    overflow-x: hidden;
  }

  .nav-actions {
    gap: 6px;
    flex-shrink: 0;
  }

  .action-btn {
    width: 32px;
    height: 32px;
    min-width: 32px;
    min-height: 32px;
  }

  .time-display {
    display: none;
  }

  .quick-actions-grid {
    grid-template-columns: 1fr;
  }

  .notifications-dropdown,
  .profile-dropdown,
  .quick-actions-dropdown,
  .recent-activity-dropdown {
    right: 0;
    left: auto;
    min-width: 280px;
    max-width: calc(100vw - var(--spacing-lg) * 2);
  }

  .profile-dropdown {
    right: 0;
    left: auto;
  }
}

@media (max-width: 768px) {
  .nav-menu,
  .nav-actions {
    display: none;
  }

  .nav-search-wrapper {
    display: none;
  }

  .mobile-menu-toggle {
    display: flex;
  }

  .nav-container {
    padding: var(--spacing-xs) var(--spacing-md);
    gap: var(--spacing-xs);
  }

  .brand-text {
    font-size: var(--font-size-sm);
  }

  .brand-icon {
    font-size: var(--font-size-base);
  }

  .nav-actions {
    display: none;
  }

  .time-display {
    display: none;
  }

  /* Show search in mobile menu */
  .mobile-menu .mobile-search {
    padding: var(--spacing-md);
    border-bottom: 1px solid var(--glass-border-light);
  }

  .mobile-search-input {
    width: 100%;
    padding: var(--spacing-md);
    background: rgba(255, 255, 255, 0.3);
    border: 2px solid var(--glass-border-light);
    border-radius: var(--radius-lg);
    font-family: var(--font-family-base);
    font-size: var(--font-size-base);
    direction: rtl;
    transition: all var(--transition-base);
  }

  .mobile-search-input:focus {
    outline: none;
    background: rgba(255, 255, 255, 0.5);
    border-color: var(--color-primary-400);
    box-shadow: 0 0 0 3px rgba(249, 115, 22, 0.1);
  }

  /* Add quick actions to mobile menu */
  .mobile-menu-footer {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: var(--spacing-sm);
  }

  .mobile-action-btn {
    flex: 1;
  }
}

@media (max-width: 480px) {
  .nav-container {
    padding: var(--spacing-xs) var(--spacing-sm);
    gap: 4px;
    overflow-x: hidden;
  }

  .brand-text {
    font-size: var(--font-size-xs);
  }

  .brand-icon {
    font-size: var(--font-size-sm);
  }

  .nav-brand {
    max-width: 120px;
  }

  .notifications-dropdown,
  .profile-dropdown {
    min-width: calc(100vw - var(--spacing-md) * 2);
    max-width: calc(100vw - var(--spacing-md) * 2);
    right: var(--spacing-md);
    left: auto;
  }

  .nav-actions {
    gap: 4px;
    flex-shrink: 0;
  }

  .action-btn {
    width: 28px;
    height: 28px;
    min-width: 28px;
    min-height: 28px;
  }

  .action-icon {
    font-size: var(--font-size-xs);
  }
}

@keyframes bounce {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-4px);
  }
}
</style>
