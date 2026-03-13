import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface DataSource {
  id: string
  name: string
  url: string
  isActive: boolean
}

export const useDataSourceStore = defineStore('dataSource', () => {
  // 默认数据源
  const defaultSources: DataSource[] = [
    {
      id: '1',
      name: '视频源1',
      url: 'https://api.apibdzy.com/api.php/provide/vod/',
      isActive: true
    }
  ]

  // 从localStorage加载数据源
  const loadFromStorage = (): DataSource[] => {
    try {
      const saved = localStorage.getItem('movieVue_dataSources')
      if (saved) {
        return JSON.parse(saved)
      }
    } catch (e) {
      console.error('加载数据源失败:', e)
    }
    return [...defaultSources]
  }

  const sources = ref<DataSource[]>(loadFromStorage())

  // 当前激活的数据源
  const activeSource = computed(() => {
    return sources.value.find(s => s.isActive) || sources.value[0]
  })

  // 保存到localStorage
  const saveToStorage = () => {
    try {
      localStorage.setItem('movieVue_dataSources', JSON.stringify(sources.value))
    } catch (e) {
      console.error('保存数据源失败:', e)
    }
  }

  // 添加数据源
  const addSource = (source: Omit<DataSource, 'id'>) => {
    const newSource: DataSource = {
      ...source,
      id: Date.now().toString()
    }
    sources.value.push(newSource)
    saveToStorage()
  }

  // 更新数据源
  const updateSource = (id: string, updates: Partial<DataSource>) => {
    const index = sources.value.findIndex(s => s.id === id)
    if (index !== -1) {
      sources.value[index] = { ...sources.value[index], ...updates }
      saveToStorage()
    }
  }

  // 删除数据源
  const deleteSource = (id: string) => {
    const index = sources.value.findIndex(s => s.id === id)
    if (index !== -1) {
      sources.value.splice(index, 1)
      // 如果删除的是当前激活的，切换到第一个
      if (sources.value.length > 0 && !sources.value.some(s => s.isActive)) {
        sources.value[0].isActive = true
      }
      saveToStorage()
    }
  }

  // 切换激活的数据源
  const setActiveSource = (id: string) => {
    sources.value.forEach(s => {
      s.isActive = s.id === id
    })
    saveToStorage()
  }

  return {
    sources,
    activeSource,
    addSource,
    updateSource,
    deleteSource,
    setActiveSource
  }
})
