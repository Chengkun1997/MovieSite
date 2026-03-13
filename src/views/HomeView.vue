<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { apiService } from '@/services/api'
import { useDataSourceStore } from '@/stores/dataSource'
import type { Category, VodListItem } from '@/types'

const router = useRouter()
const dataSourceStore = useDataSourceStore()

// 状态
const categories = ref<Category[]>([])
const currentCategory = ref<number>(0)
const vodList = ref<VodListItem[]>([])
const page = ref(1)
const pagecount = ref(1)
const loading = ref(false)
const loadingMore = ref(false)

// 海报缓存
const posterCache = ref<Map<number, string>>(new Map())
const loadingPosters = ref<Set<number>>(new Set())

// 分类编辑模式
const isEditMode = ref(false)
const hiddenCategories = ref<Set<number>>(new Set())

// 计算属性
const activeSource = computed(() => dataSourceStore.activeSource)

// 可见的分类列表
const visibleCategories = computed(() => {
  return categories.value.filter(cat => !hiddenCategories.value.has(cat.type_id))
})

// 加载分类
const loadCategories = async () => {
  if (!activeSource.value) return
  try {
    const data = await apiService.getCategories(activeSource.value.url)
    categories.value = [{ type_id: 0, type_name: '全部' }, ...data]
  } catch (e) {
    console.error('加载分类失败:', e)
  }
}

// 加载影视列表
const loadVodList = async (reset = false) => {
  if (!activeSource.value) return
  if (reset) {
    page.value = 1
    vodList.value = []
  }
  if (loading.value || loadingMore.value) return

  const isLoadMore = !reset && page.value > 1
  if (isLoadMore) {
    loadingMore.value = true
  } else {
    loading.value = true
  }

  try {
    const data = await apiService.getVodList(activeSource.value.url, {
      page: page.value,
      typeId: currentCategory.value || undefined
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
    console.error('加载影视列表失败:', e)
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

// 异步加载海报
const loadPostersAsync = async (list: VodListItem[]) => {
  if (!activeSource.value) return
  
  const ids = list
    .filter(item => !posterCache.value.has(item.vod_id) && !loadingPosters.value.has(item.vod_id))
    .map(item => item.vod_id)
  
  if (ids.length === 0) return
  
  ids.forEach(id => loadingPosters.value.add(id))
  
  try {
    const details = await apiService.getVodDetail(activeSource.value.url, ids.slice(0, 20))
    details.forEach(detail => {
      if (detail.vod_pic) {
        posterCache.value.set(detail.vod_id, detail.vod_pic)
      }
      loadingPosters.value.delete(detail.vod_id)
    })
  } catch (e) {
    console.error('加载海报失败:', e)
    ids.forEach(id => loadingPosters.value.delete(id))
  }
}

// 获取海报URL
const getPosterUrl = (vodId: number) => {
  return posterCache.value.get(vodId) || ''
}

// 切换分类
const switchCategory = (typeId: number) => {
  currentCategory.value = typeId
  loadVodList(true)
}

// 加载更多
const loadMore = () => {
  if (page.value < pagecount.value) {
    page.value++
    loadVodList()
  }
}

// 跳转到详情
const goToDetail = (id: number) => {
  router.push(`/detail/${id}`)
}

// 切换编辑模式
const toggleEditMode = () => {
  isEditMode.value = !isEditMode.value
}

// 切换分类显隐
const toggleCategoryVisibility = (typeId: number) => {
  if (hiddenCategories.value.has(typeId)) {
    hiddenCategories.value.delete(typeId)
  } else {
    hiddenCategories.value.add(typeId)
  }
  // 保存到本地存储
  localStorage.setItem('hiddenCategories', JSON.stringify([...hiddenCategories.value]))
}

// 从本地存储加载隐藏的分类
const loadHiddenCategories = () => {
  try {
    const saved = localStorage.getItem('hiddenCategories')
    if (saved) {
      hiddenCategories.value = new Set(JSON.parse(saved))
    }
  } catch (e) {
    console.error('加载隐藏分类失败:', e)
  }
}

// 监听数据源变化
watch(activeSource, () => {
  loadCategories()
  loadVodList(true)
}, { immediate: true })

// 监听分类变化
watch(currentCategory, () => {
  loadVodList(true)
})

onMounted(() => {
  loadHiddenCategories()
})
</script>

<template>
  <div class="home-view">
    <!-- 分类导航 -->
    <div class="category-section">
      <div class="category-header">
        <h2>分类筛选</h2>
        <button class="edit-btn" @click="toggleEditMode">
          {{ isEditMode ? '完成' : '编辑' }}
        </button>
      </div>
      
      <div class="category-list" :class="{ 'edit-mode': isEditMode }">
        <button
          v-for="cat in categories"
          :key="cat.type_id"
          class="category-btn"
          :class="{ 
            active: currentCategory === cat.type_id,
            hidden: hiddenCategories.has(cat.type_id)
          }"
          @click="!isEditMode && switchCategory(cat.type_id)"
        >
          <span class="cat-name">{{ cat.type_name }}</span>
          <span 
            v-if="isEditMode" 
            class="visibility-toggle"
            @click.stop="toggleCategoryVisibility(cat.type_id)"
          >
            {{ hiddenCategories.has(cat.type_id) ? '👁️‍🗨️' : '👁️' }}
          </span>
        </button>
      </div>
      
      <div v-if="isEditMode" class="edit-hint">
        <p>💡 点击眼睛图标可显示/隐藏分类。隐藏的分类将不在首页显示。</p>
      </div>
    </div>

    <!-- 影视列表 -->
    <div class="vod-section">
      <div v-if="loading && vodList.length === 0" class="loading-state">
        <div class="loading-spinner"></div>
        <p>加载中...</p>
      </div>

      <div v-else-if="vodList.length === 0" class="empty-state">
        <p>暂无数据</p>
      </div>

      <div v-else class="vod-grid">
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

      <!-- 加载更多 -->
      <div v-if="vodList.length > 0" class="load-more">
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
.home-view {
  padding: 16px;
  max-width: 1400px;
  margin: 0 auto;
}

@media (min-width: 768px) {
  .home-view {
    padding: 20px;
  }
}

/* 分类导航 */
.category-section {
  margin-bottom: 20px;
  padding: 16px;
  background: #1a1a1a;
  border-radius: 12px;
}

@media (min-width: 768px) {
  .category-section {
    margin-bottom: 24px;
    padding: 20px;
  }
}

.category-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.category-header h2 {
  font-size: 16px;
  color: #fff;
  margin: 0;
}

@media (min-width: 768px) {
  .category-header h2 {
    font-size: 18px;
  }
}

.edit-btn {
  padding: 6px 14px;
  border-radius: 16px;
  border: none;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
  font-size: 13px;
  cursor: pointer;
  transition: opacity 0.3s;
}

.edit-btn:hover {
  opacity: 0.9;
}

.category-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

@media (min-width: 768px) {
  .category-list {
    gap: 10px;
  }
}

.category-btn {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 20px;
  border: none;
  background: #2a2a2a;
  color: #999;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s;
}

@media (min-width: 768px) {
  .category-btn {
    padding: 8px 16px;
    font-size: 14px;
  }
}

.category-btn:hover {
  background: #3a3a3a;
  color: #fff;
}

.category-btn.active {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: #fff;
}

.category-btn.hidden {
  opacity: 0.4;
  background: #1a1a1a;
}

.visibility-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: rgba(255,255,255,0.2);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.visibility-toggle:hover {
  background: rgba(255,255,255,0.3);
}

.edit-hint {
  margin-top: 12px;
  padding: 10px 14px;
  background: rgba(102, 126, 234, 0.1);
  border-radius: 8px;
  border-left: 3px solid #667eea;
}

.edit-hint p {
  margin: 0;
  font-size: 13px;
  color: #aaa;
  line-height: 1.5;
}

/* 加载状态 */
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

/* 影视网格 - 自适应布局 */
.vod-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

@media (min-width: 480px) {
  .vod-grid {
    grid-template-columns: repeat(3, 1fr);
    gap: 14px;
  }
}

@media (min-width: 640px) {
  .vod-grid {
    grid-template-columns: repeat(4, 1fr);
    gap: 16px;
  }
}

@media (min-width: 768px) {
  .vod-grid {
    grid-template-columns: repeat(4, 1fr);
    gap: 20px;
  }
}

@media (min-width: 1024px) {
  .vod-grid {
    grid-template-columns: repeat(5, 1fr);
    gap: 20px;
  }
}

@media (min-width: 1280px) {
  .vod-grid {
    grid-template-columns: repeat(6, 1fr);
    gap: 24px;
  }
}

/* 影视卡片 */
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

@media (min-width: 768px) {
  .poster-placeholder {
    font-size: 32px;
  }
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
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(102, 126, 234, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 16px;
  padding-left: 3px;
}

@media (min-width: 768px) {
  .play-icon {
    width: 50px;
    height: 50px;
    font-size: 20px;
  }
}

.vod-remarks {
  position: absolute;
  top: 6px;
  right: 6px;
}
</style>