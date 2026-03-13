<template>
  <div class="app-layout">
    <!-- PC端顶部导航 -->
    <header class="header" :class="{ 'scrolled': isScrolled }">
      <div class="header-inner">
        <div class="logo" @click="goHome">
          <span class="logo-icon">🎬</span>
          <span class="logo-text">MovieVue</span>
        </div>

        <!-- PC端导航 -->
        <nav class="nav-menu" v-if="!isMobile">
          <router-link to="/" class="nav-item" :class="{ active: $route.path === '/' }">
            首页
          </router-link>
          <router-link to="/config" class="nav-item" :class="{ active: $route.path === '/config' }">
            数据源
          </router-link>
        </nav>

        <!-- 搜索框 -->
        <div class="search-box" v-if="!isMobile">
          <input
            v-model="searchKeyword"
            @keyup.enter="doSearch"
            type="text"
            placeholder="搜索影视..."
          />
          <button @click="doSearch">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <circle cx="11" cy="11" r="8" stroke-width="2"/>
              <path d="m21 21-4.35-4.35" stroke-width="2"/>
            </svg>
          </button>
        </div>

        <!-- 当前数据源 -->
        <div class="data-source" v-if="!isMobile && activeSource">
          <span class="source-label">当前源:</span>
          <span class="source-name">{{ activeSource.name }}</span>
        </div>

        <!-- 移动端菜单按钮 -->
        <button class="menu-btn" v-if="isMobile" @click="showMobileMenu = true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M3 12h18M3 6h18M3 18h18" stroke-width="2"/>
          </svg>
        </button>
      </div>
    </header>

    <!-- 移动端侧边菜单 -->
    <div class="mobile-menu" v-if="isMobile" :class="{ open: showMobileMenu }">
      <div class="menu-overlay" @click="showMobileMenu = false"></div>
      <div class="menu-content">
        <div class="menu-header">
          <span class="logo-icon">🎬</span>
          <span class="logo-text">MovieVue</span>
          <button class="close-btn" @click="showMobileMenu = false">✕</button>
        </div>

        <div class="mobile-search">
          <input
            v-model="searchKeyword"
            @keyup.enter="doSearchMobile"
            type="text"
            placeholder="搜索影视..."
          />
          <button @click="doSearchMobile">搜索</button>
        </div>

        <nav class="mobile-nav">
          <router-link to="/" @click="showMobileMenu = false">
            <span class="icon">🏠</span>
            首页
          </router-link>
          <router-link to="/config" @click="showMobileMenu = false">
            <span class="icon">⚙️</span>
            数据源配置
          </router-link>
        </nav>

        <div class="mobile-source" v-if="activeSource">
          <span class="label">当前数据源:</span>
          <span class="name">{{ activeSource.name }}</span>
        </div>
      </div>
    </div>

    <!-- 主内容区 -->
    <main class="main-content" :class="{ 'has-header': true }">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>

    <!-- 底部 -->
    <!-- <footer class="footer">
      <p>MovieVue - 纯前端影视网站</p>
      <p>本站仅供学习交流，所有资源均来自网络</p>
    </footer> -->
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useDataSourceStore } from '@/stores/dataSource'

const router = useRouter()
const route = useRoute()
const dataSourceStore = useDataSourceStore()

// 响应式状态
const isMobile = ref(false)
const isScrolled = ref(false)
const showMobileMenu = ref(false)
const searchKeyword = ref('')

// 计算属性
const activeSource = computed(() => dataSourceStore.activeSource)

// 方法
const checkMobile = () => {
  isMobile.value = window.innerWidth <= 768
}

const handleScroll = () => {
  isScrolled.value = window.scrollY > 50
}

const goHome = () => {
  router.push('/')
}

const doSearch = () => {
  if (searchKeyword.value.trim()) {
    router.push({
      path: '/search',
      query: { wd: searchKeyword.value.trim() }
    })
    searchKeyword.value = ''
  }
}

const doSearchMobile = () => {
  doSearch()
  showMobileMenu.value = false
}

// 生命周期
onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
  window.addEventListener('scroll', handleScroll)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
  window.removeEventListener('scroll', handleScroll)
})
</script>

<style scoped>
.app-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #0f0f0f;
}

/* 头部样式 */
.header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  background: transparent;
  transition: all 0.3s ease;
}

.header.scrolled {
  background: rgba(15, 15, 15, 0.95);
  backdrop-filter: blur(10px);
  box-shadow: 0 2px 20px rgba(0, 0, 0, 0.3);
}

.header-inner {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 20px;
  height: 70px;
  display: flex;
  align-items: center;
  gap: 20px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  transition: opacity 0.3s;
}

.logo:hover {
  opacity: 0.8;
}

.logo-icon {
  font-size: 28px;
}

.logo-text {
  font-size: 22px;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

/* 导航菜单 */
.nav-menu {
  display: flex;
  gap: 8px;
}

.nav-item {
  padding: 8px 16px;
  border-radius: 8px;
  color: #999;
  text-decoration: none;
  font-size: 14px;
  transition: all 0.3s;
}

.nav-item:hover {
  color: #fff;
  background: rgba(255, 255, 255, 0.1);
}

.nav-item.active {
  color: #fff;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

/* 搜索框 */
.search-box {
  display: flex;
  align-items: center;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 25px;
  padding: 4px 4px 4px 16px;
  transition: all 0.3s;
}

.search-box:focus-within {
  background: rgba(255, 255, 255, 0.15);
  box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.5);
}

.search-box input {
  background: none;
  border: none;
  color: #fff;
  font-size: 14px;
  width: 150px;
  outline: none;
}

.search-box input::placeholder {
  color: #888;
}

.search-box button {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: opacity 0.3s;
}

.search-box button:hover {
  opacity: 0.8;
}

.search-box button svg {
  width: 16px;
  height: 16px;
  color: #fff;
}

/* 数据源显示 */
.data-source {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
}

.source-label {
  color: #666;
}

.source-name {
  color: #667eea;
  font-weight: 500;
}

/* 移动端菜单按钮 */
.menu-btn {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-left: auto;
}

.menu-btn svg {
  width: 24px;
  height: 24px;
  color: #fff;
}

/* 移动端侧边菜单 */
.mobile-menu {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 2000;
  visibility: hidden;
  opacity: 0;
  transition: all 0.3s;
}

.mobile-menu.open {
  visibility: visible;
  opacity: 1;
}

.menu-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
}

.menu-content {
  position: absolute;
  top: 0;
  right: 0;
  width: 280px;
  height: 100%;
  background: #1a1a1a;
  padding: 20px;
  transform: translateX(100%);
  transition: transform 0.3s;
  overflow-y: auto;
}

.mobile-menu.open .menu-content {
  transform: translateX(0);
}

.menu-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid #333;
}

.menu-header .logo-icon {
  font-size: 24px;
}

.menu-header .logo-text {
  font-size: 18px;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  flex: 1;
}

.close-btn {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: #333;
  border: none;
  color: #fff;
  font-size: 16px;
  cursor: pointer;
}

.mobile-search {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
}

.mobile-search input {
  flex: 1;
  height: 40px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px solid #333;
  background: #2a2a2a;
  color: #fff;
  font-size: 14px;
}

.mobile-search button {
  height: 40px;
  padding: 0 16px;
  border-radius: 8px;
  border: none;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  font-size: 14px;
  cursor: pointer;
}

.mobile-nav {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 20px;
}

.mobile-nav a {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 8px;
  color: #ccc;
  font-size: 14px;
  transition: all 0.3s;
}

.mobile-nav a:hover {
  background: #2a2a2a;
  color: #fff;
}

.mobile-nav .icon {
  font-size: 20px;
}

.mobile-source {
  padding: 16px;
  background: #2a2a2a;
  border-radius: 8px;
}

.mobile-source .label {
  display: block;
  font-size: 12px;
  color: #888;
  margin-bottom: 4px;
}

.mobile-source .name {
  font-size: 14px;
  color: #667eea;
  font-weight: 500;
}

/* 主内容区 */
.main-content {
  flex: 1;
  padding-top: 70px;
  min-height: calc(100vh - 70px);
}

/* 底部 */
.footer {
  padding: 40px 20px;
  text-align: center;
  background: #1a1a1a;
  border-top: 1px solid #2a2a2a;
}

.footer p {
  margin: 0 0 8px;
  color: #666;
  font-size: 14px;
}

.footer p:last-child {
  margin-bottom: 0;
  font-size: 12px;
  color: #444;
}

/* 响应式调整 */
@media (max-width: 768px) {
  .header-inner {
    padding: 0 16px;
  }
  
  .logo-text {
    font-size: 18px;
  }
  
  .main-content {
    padding-top: 60px;
  }
}
</style>
