<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { apiService } from '@/services/api'
import { useDataSourceStore } from '@/stores/dataSource'
import { parsePlaySources, formatActors } from '@/utils/videoParser'
import type { VodDetail } from '@/types'

const route = useRoute()
const router = useRouter()
const dataSourceStore = useDataSourceStore()

const detail = ref<VodDetail | null>(null)
const loading = ref(true)
const error = ref('')

const playSources = computed(() => {
  if (!detail.value) return []
  return parsePlaySources(detail.value.vod_play_from, detail.value.vod_play_url)
})

const activeSource = computed(() => dataSourceStore.activeSource)

const loadDetail = async () => {
  const id = parseInt(route.params.id as string)
  if (!id || !activeSource.value) return

  loading.value = true
  error.value = ''

  try {
    const details = await apiService.getVodDetail(activeSource.value.url, id)
    if (details.length > 0) {
      detail.value = details[0]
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

const goBack = () => {
  router.back()
}

const goToPlay = (episodeIndex: number, sourceIndex: number = 0) => {
  if (!detail.value) return
  router.push({
    path: `/play/${detail.value.vod_id}`,
    query: {
      ep: episodeIndex.toString(),
      s: sourceIndex.toString()
    }
  })
}

watch(() => route.params.id, loadDetail)
watch(activeSource, loadDetail)

onMounted(loadDetail)
</script>

<template>
  <div class="detail-view">
    <!-- 加载中 -->
    <div v-if="loading" class="loading-state">
      <div class="loading-spinner"></div>
      <p>加载中...</p>
    </div>

    <!-- 错误 -->
    <div v-else-if="error" class="error-state">
      <p>{{ error }}</p>
      <button @click="goBack" class="back-btn">返回</button>
    </div>

    <!-- 详情内容 -->
    <div v-else-if="detail" class="detail-content">
      <!-- 返回按钮 -->
      <button class="back-btn-float" @click="goBack">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <path d="M19 12H5M12 19l-7-7 7-7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        返回
      </button>

      <!-- 头部信息 -->
      <div class="detail-header">
        <div class="poster-section">
          <div class="poster-wrapper">
            <img v-if="detail.vod_pic" :src="detail.vod_pic" :alt="detail.vod_name" />
            <div v-else class="poster-placeholder">
              {{ detail.vod_name.slice(0, 2) }}
            </div>
          </div>
        </div>

        <div class="info-section">
          <h1 class="vod-title">{{ detail.vod_name }}</h1>
          <div class="meta-info">
            <span class="type-tag">{{ detail.type_name }}</span>
            <span class="time">{{ detail.vod_time }}</span>
          </div>
          <div class="vod-meta" v-if="detail.vod_actor">
            <span class="label">演员:</span>
            <span class="value">{{ formatActors(detail.vod_actor) }}</span>
          </div>
          <div class="vod-meta" v-if="detail.vod_director">
            <span class="label">导演:</span>
            <span class="value">{{ detail.vod_director }}</span>
          </div>
          <div class="vod-content" v-if="detail.vod_content">
            <h3>剧情简介</h3>
            <p>{{ detail.vod_content }}</p>
          </div>
        </div>
      </div>

      <!-- 播放列表 -->
      <div class="play-section" v-if="playSources.length > 0">
        <h2 class="section-title">播放列表</h2>
        <div class="sources-tabs" v-if="playSources.length > 1">
          <button
            v-for="(source, index) in playSources"
            :key="index"
            class="source-tab"
            :class="{ active: index === 0 }"
          >
            {{ source.name }}
          </button>
        </div>
        <div class="episodes-list">
          <button
            v-for="(episode, index) in playSources[0]?.episodes || []"
            :key="index"
            class="episode-btn"
            @click="goToPlay(index, 0)"
          >
            {{ episode.name }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.detail-view {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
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

.back-btn {
  padding: 10px 24px;
  border-radius: 20px;
  border: none;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  font-size: 14px;
  cursor: pointer;
  margin-top: 16px;
}

/* 返回按钮浮动 */
.back-btn-float {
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

.back-btn-float:hover {
  background: rgba(255, 255, 255, 0.2);
}

.back-btn-float svg {
  width: 20px;
  height: 20px;
}

/* 详情头部 */
.detail-header {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 32px;
  margin-bottom: 40px;
}

@media (max-width: 768px) {
  .detail-header {
    grid-template-columns: 1fr;
    gap: 24px;
  }
}

.poster-section {
  flex-shrink: 0;
}

.poster-wrapper {
  aspect-ratio: 3/4;
  border-radius: 12px;
  overflow: hidden;
  background: #2a2a2a;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
}

.poster-wrapper img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.poster-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  font-size: 32px;
  font-weight: bold;
}

.info-section {
  color: #fff;
}

.vod-title {
  font-size: 28px;
  font-weight: 700;
  margin: 0 0 12px;
  line-height: 1.3;
}

@media (min-width: 768px) {
  .vod-title {
    font-size: 36px;
  }
}

.meta-info {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.type-tag {
  padding: 4px 12px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  font-size: 12px;
  border-radius: 4px;
}

.time {
  color: #888;
  font-size: 14px;
}

.vod-meta {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 14px;
}

.vod-meta .label {
  color: #888;
  flex-shrink: 0;
}

.vod-meta .value {
  color: #ccc;
}

.vod-content {
  margin-top: 24px;
}

.vod-content h3 {
  font-size: 16px;
  margin: 0 0 12px;
  color: #fff;
}

.vod-content p {
  font-size: 14px;
  line-height: 1.8;
  color: #aaa;
  margin: 0;
}

/* 播放区域 */
.play-section {
  margin-top: 40px;
}

.section-title {
  font-size: 20px;
  color: #fff;
  margin: 0 0 20px;
}

.sources-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.source-tab {
  padding: 8px 16px;
  border-radius: 20px;
  border: none;
  background: #2a2a2a;
  color: #999;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s;
}

.source-tab:hover {
  background: #3a3a3a;
  color: #fff;
}

.source-tab.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}

.episodes-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.episode-btn {
  padding: 8px 16px;
  border-radius: 6px;
  border: none;
  background: #2a2a2a;
  color: #ccc;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s;
}

.episode-btn:hover {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}
</style>
