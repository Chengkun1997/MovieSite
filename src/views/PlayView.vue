<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Hls from 'hls.js'
import { apiService } from '@/services/api'
import { useDataSourceStore } from '@/stores/dataSource'
import { parsePlaySources } from '@/utils/videoParser'
import type { VodDetail } from '@/types'

const route = useRoute()
const router = useRouter()
const dataSourceStore = useDataSourceStore()

// 状态
const detail = ref<VodDetail | null>(null)
const loading = ref(true)
const error = ref('')
const videoRef = ref<HTMLVideoElement | null>(null)
const hls = ref<Hls | null>(null)

const currentEpisode = ref(0)
const currentSource = ref(0)

// 计算属性
const playSources = computed(() => {
  if (!detail.value) return []
  return parsePlaySources(detail.value.vod_play_from, detail.value.vod_play_url)
})

const currentPlayUrl = computed(() => {
  const source = playSources.value[currentSource.value]
  if (!source) return ''
  const episode = source.episodes[currentEpisode.value]
  return episode?.url || ''
})

const activeSource = computed(() => dataSourceStore.activeSource)

// 初始化HLS播放器
const initHlsPlayer = () => {
  if (!videoRef.value) return

  // 销毁之前的实例
  if (hls.value) {
    hls.value.destroy()
    hls.value = null
  }

  const url = currentPlayUrl.value
  if (!url) return

  if (Hls.isSupported()) {
    hls.value = new Hls({
      enableWorker: true,
      lowLatencyMode: true,
      backBufferLength: 90,
    })

    hls.value.loadSource(url)
    hls.value.attachMedia(videoRef.value)

    hls.value.on(Hls.Events.MANIFEST_PARSED, () => {
      videoRef.value?.play().catch(() => {
        // 自动播放被阻止，忽略错误
      })
    })

    hls.value.on(Hls.Events.ERROR, (event, data) => {
      if (data.fatal) {
        switch (data.type) {
          case Hls.ErrorTypes.NETWORK_ERROR:
            console.error('网络错误，尝试恢复...')
            hls.value?.startLoad()
            break
          case Hls.ErrorTypes.MEDIA_ERROR:
            console.error('媒体错误，尝试恢复...')
            hls.value?.recoverMediaError()
            break
          default:
            console.error('无法恢复的错误')
            hls.value?.destroy()
            break
        }
      }
    })
  } else if (videoRef.value.canPlayType('application/vnd.apple.mpegurl')) {
    // 原生支持HLS（Safari）
    videoRef.value.src = url
    videoRef.value.addEventListener('loadedmetadata', () => {
      videoRef.value?.play().catch(() => {
        // 自动播放被阻止，忽略错误
      })
    })
  } else {
    error.value = '您的浏览器不支持HLS播放'
  }
}

// 加载详情
const loadDetail = async () => {
  const id = parseInt(route.params.id as string)
  if (!id || !activeSource.value) return

  loading.value = true
  error.value = ''

  try {
    const details = await apiService.getVodDetail(activeSource.value.url, id)
    if (details.length > 0) {
      detail.value = details[0]
      // 从URL参数获取集数
      const ep = parseInt(route.query.ep as string) || 0
      const s = parseInt(route.query.s as string) || 0
      currentEpisode.value = ep
      currentSource.value = s

      // 等待DOM更新后初始化播放器
      nextTick(() => {
        initHlsPlayer()
      })
    } else {
      error.value = '未找到该影视'
    }
  } catch (e) {
    error.value = '加载失败，请重试'
    console.error('加载详情失败:', e)
  } finally {
    loading.value = false
  }
}

// 切换播放源
const switchSource = (index: number) => {
  currentSource.value = index
  currentEpisode.value = 0
  initHlsPlayer()
}

// 切换剧集
const switchEpisode = (index: number) => {
  currentEpisode.value = index
  initHlsPlayer()
  // 更新URL
  router.replace({
    path: route.path,
    query: { ep: index.toString(), s: currentSource.value.toString() }
  })
}

// 返回
const goBack = () => {
  router.back()
}

watch(() => route.params.id, loadDetail)
watch(activeSource, loadDetail)

onMounted(loadDetail)

onUnmounted(() => {
  if (hls.value) {
    hls.value.destroy()
    hls.value = null
  }
})
</script>

<template>
  <div class="play-view">
    <!-- 返回按钮 -->
    <button class="back-btn" @click="goBack">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
        <path d="M19 12H5M12 19l-7-7 7-7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      返回
    </button>

    <!-- 加载中 -->
    <div v-if="loading" class="loading-state">
      <div class="loading-spinner"></div>
      <p>加载中...</p>
    </div>

    <!-- 错误 -->
    <div v-else-if="error" class="error-state">
      <p>{{ error }}</p>
    </div>

    <!-- 播放内容 -->
    <div v-else-if="detail" class="play-content">
      <!-- 视频播放器 -->
      <div class="player-container">
        <video
          ref="videoRef"
          class="video-player"
          controls
          playsinline
          webkit-playsinline
          x5-playsinline
        ></video>
        <div class="player-overlay" v-if="!currentPlayUrl">
          <p>暂无播放地址</p>
        </div>
      </div>

      <!-- 影视信息 -->
      <div class="vod-info-bar">
        <h2>{{ detail.vod_name }}</h2>
        <span class="episode-info" v-if="playSources[currentSource]?.episodes[currentEpisode]">
          正在播放: {{ playSources[currentSource].episodes[currentEpisode].name }}
        </span>
      </div>

      <!-- 播放源切换 -->
      <div class="sources-section" v-if="playSources.length > 1">
        <h3>播放源</h3>
        <div class="sources-list">
          <button
            v-for="(source, index) in playSources"
            :key="index"
            class="source-btn"
            :class="{ active: currentSource === index }"
            @click="switchSource(index)"
          >
            {{ source.name }}
          </button>
        </div>
      </div>

      <!-- 剧集列表 -->
      <div class="episodes-section" v-if="playSources[currentSource]?.episodes.length > 0">
        <h3>选集</h3>
        <div class="episodes-grid">
          <button
            v-for="(episode, index) in playSources[currentSource].episodes"
            :key="index"
            class="episode-btn"
            :class="{ active: currentEpisode === index }"
            @click="switchEpisode(index)"
          >
            {{ episode.name }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.play-view {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.back-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-radius: 20px;
  border: none;
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
  font-size: 14px;
  cursor: pointer;
  margin-bottom: 20px;
  transition: background 0.3s;
}

.back-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}

.back-btn svg {
  width: 20px;
  height: 20px;
}

.loading-state,
.error-state {
  text-align: center;
  padding: 100px 20px;
  color: #666;
}

.loading-spinner {
  width: 50px;
  height: 50px;
  border: 3px solid #333;
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 20px;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 播放容器 */
.player-container {
  position: relative;
  width: 100%;
  aspect-ratio: 16/9;
  background: #000;
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 20px;
}

.video-player {
  width: 100%;
  height: 100%;
}

.player-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #1a1a1a;
  color: #666;
}

/* 影视信息栏 */
.vod-info-bar {
  padding: 16px;
  background: #1a1a1a;
  border-radius: 12px;
  margin-bottom: 20px;
}

.vod-info-bar h2 {
  font-size: 18px;
  color: #fff;
  margin: 0 0 8px;
}

.episode-info {
  font-size: 14px;
  color: #667eea;
}

/* 播放源区域 */
.sources-section {
  margin-bottom: 20px;
}

.sources-section h3 {
  font-size: 16px;
  color: #fff;
  margin: 0 0 12px;
}

.sources-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.source-btn {
  padding: 8px 16px;
  border-radius: 20px;
  border: none;
  background: #2a2a2a;
  color: #999;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s;
}

.source-btn:hover {
  background: #3a3a3a;
  color: #fff;
}

.source-btn.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}

/* 剧集区域 */
.episodes-section {
  margin-bottom: 20px;
}

.episodes-section h3 {
  font-size: 16px;
  color: #fff;
  margin: 0 0 12px;
}

.episodes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
  gap: 8px;
}

@media (min-width: 768px) {
  .episodes-grid {
    grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  }
}

.episode-btn {
  padding: 10px;
  border-radius: 8px;
  border: none;
  background: #2a2a2a;
  color: #ccc;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.episode-btn:hover {
  background: #3a3a3a;
  color: #fff;
}

.episode-btn.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}
</style>
