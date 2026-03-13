<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { apiService } from '@/services/api'
import { useDataSourceStore } from '@/stores/dataSource'
import type { VodListItem } from '@/types'

const route = useRoute()
const router = useRouter()
const dataSourceStore = useDataSourceStore()

const keyword = computed(() => (route.query.wd as string) || '')
const vodList = ref<VodListItem[]>([])
const page = ref(1)
const pagecount = ref(1)
const loading = ref(false)
const loadingMore = ref(false)

// 海报缓存
const posterCache = ref<Map<number, string>>(new Map())

const activeSource = computed(() => dataSourceStore.activeSource)

const loadSearchResults = async (reset = false) => {
  if (!activeSource.value || !keyword.value) return

  if (reset) {
    page.value = 1
    vodList.value = []
  }

  const isLoadMore = !reset && page.value > 1
  if (isLoadMore) {
    loadingMore.value = true
  } else {
    loading.value = true
  }

  try {
    const data = await apiService.getVodList(activeSource.value.url, {
      page: page.value,
      wd: keyword.value
    })

    if (reset) {
      vodList.value = data.list
    } else {
      vodList.value.push(...data.list)
    }
    pagecount.value = data.pagecount

    // 异步加载海报
    loadPostersAsync(data.list)
  } catch (e) {
    console.error('搜索失败:', e)
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

// 异步加载海报
const loadPostersAsync = async (list: VodListItem[]) => {
  if (!activeSource.value) return

  const ids = list
    .filter(item => !posterCache.value.has(item.vod_id))
    .map(item => item.vod_id)

  if (ids.length === 0) return

  try {
    const details = await apiService.getVodDetail(activeSource.value.url, ids.slice(0, 20))
    details.forEach(detail => {
      if (detail.vod_pic) {
        posterCache.value.set(detail.vod_id, detail.vod_pic)
      }
    })
  } catch (e) {
    console.error('加载海报失败:', e)
  }
}

const getPosterUrl = (vodId: number) => {
  return posterCache.value.get(vodId) || ''
}

const loadMore = () => {
  if (page.value < pagecount.value) {
    page.value++
    loadSearchResults()
  }
}

const goToDetail = (id: number) => {
  router.push(`/detail/${id}`)
}

// 监听路由参数变化
watch(() => route.query.wd, () => {
  loadSearchResults(true)
})

onMounted(() => {
  loadSearchResults(true)
})
</script>

<template>
  <div class="search-view">
    <div class="search-header">
      <h1>搜索结果: {{ keyword }}</h1>
    </div>

    <div v-if="loading && vodList.length === 0" class="loading-state">
      <div class="loading-spinner"></div>
      <p>搜索中...</p>
    </div>

    <div v-else-if="vodList.length === 0" class="empty-state">
      <p>未找到相关影视</p>
    </div>

    <div v-else class="search-results">
      <div class="vod-grid">
        <div
          v-for="vod in vodList"
          :key="vod.vod_id"
          class="vod-card"
          @click="goToDetail(vod.vod_id)"
        >
          <div class="vod-poster">
            <img
              v-if="getPosterUrl(vod.vod_id)"
              :src="getPosterUrl(vod.vod_id)"
              :alt="vod.vod_name"
              loading="lazy"
            />
            <div v-else class="poster-placeholder">
              <span>{{ vod.vod_name.slice(0, 2) }}</span>
            </div>
            <div class="vod-overlay">
              <span class="play-icon">▶</span>
            </div>
            <div class="vod-remarks" v-if="vod.vod_remarks">
              {{ vod.vod_remarks }}
            </div>
          </div>
          <div class="vod-info">
            <h3 class="vod-name" :title="vod.vod_name">{{ vod.vod_name }}</h3>
            <p class="vod-type">{{ vod.type_name }}</p>
          </div>
        </div>
      </div>

      <div class="load-more">
        <button
          v-if="page < pagecount"
          class="load-more-btn"
          :disabled="loadingMore"
          @click="loadMore"
        >
          <span v-if="loadingMore">加载中...</span>
          <span v-else>加载更多</span>
        </button>
        <p v-else class="no-more">已经到底了</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.search-view {
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px;
}

.search-header {
  margin-bottom: 24px;
}

.search-header h1 {
  font-size: 20px;
  color: #fff;
  margin: 0;
}

.loading-state,
.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #666;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #333;
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 16px;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.vod-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 20px;
}

@media (min-width: 768px) {
  .vod-grid {
    grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    gap: 24px;
  }
}

.vod-card {
  cursor: pointer;
  transition: transform 0.3s;
}

.vod-card:hover {
  transform: translateY(-4px);
}

.vod-poster {
  position: relative;
  aspect-ratio: 3/4;
  border-radius: 8px;
  overflow: hidden;
  background: #2a2a2a;
}

.vod-poster img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s;
}

.vod-card:hover .vod-poster img {
  transform: scale(1.05);
}

.poster-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  font-size: 24px;
  font-weight: bold;
}

.vod-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s;
}

.vod-card:hover .vod-overlay {
  opacity: 1;
}

.play-icon {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background: rgba(102, 126, 234, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 20px;
  padding-left: 4px;
}

.vod-remarks {
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 4px 8px;
  background: rgba(102, 126, 234, 0.9);
  color: #fff;
  font-size: 12px;
  border-radius: 4px;
}

.vod-info {
  padding: 12px 4px;
}

.vod-name {
  font-size: 14px;
  font-weight: 500;
  color: #fff;
  margin: 0 0 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.vod-type {
  font-size: 12px;
  color: #666;
  margin: 0;
}

.load-more {
  text-align: center;
  padding: 40px 20px;
}

.load-more-btn {
  padding: 12px 40px;
  border-radius: 25px;
  border: none;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  font-size: 14px;
  cursor: pointer;
  transition: opacity 0.3s;
}

.load-more-btn:hover:not(:disabled) {
  opacity: 0.9;
}

.load-more-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.no-more {
  color: #666;
  font-size: 14px;
}
</style>
