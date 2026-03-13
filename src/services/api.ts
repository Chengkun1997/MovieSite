import type { Category, VodListItem, VodDetail, PageData } from '@/types'

// 多个CORS代理服务 - 自动轮询
const CORS_PROXIES = [
  'https://api.allorigins.win/raw?url=',
  'https://api.codetabs.com/v1/proxy?quest=',
  'https://corsproxy.io/?',
  'https://api.allorigins.win/raw?url=',
]

class ApiService {
  private currentProxyIndex = 0
  private requestTimeout = 30000 // 30秒超时

  // 获取当前代理URL
  private getCurrentProxy(): string {
    return CORS_PROXIES[this.currentProxyIndex]
  }

  // 切换到下一个代理
  private switchToNextProxy(): void {
    this.currentProxyIndex = (this.currentProxyIndex + 1) % CORS_PROXIES.length
    console.log(`切换到代理: ${this.getCurrentProxy()}`)
  }

  // 构建完整的API URL（添加代理）
  private buildUrl(baseUrl: string, params: Record<string, string>): string {
    const queryParams = new URLSearchParams(params).toString()
    const fullUrl = `${baseUrl}?${queryParams}`
    return `${this.getCurrentProxy()}${encodeURIComponent(fullUrl)}`
  }

  // 通用请求方法，带自动重试和超时处理
  private async requestWithRetry<T>(
    url: string,
    retries: number = CORS_PROXIES.length
  ): Promise<T> {
    try {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), this.requestTimeout)

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
        signal: controller.signal
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      return data
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        console.warn('请求超时')
      }
      if (retries > 1) {
        console.warn(`请求失败，尝试切换代理...`)
        this.switchToNextProxy()
        // 重新构建URL使用新代理
        const newUrl = url.replace(/^https?:\/\/[^/]+/, this.getCurrentProxy().replace(/\/$/, ''))
        return this.requestWithRetry(newUrl, retries - 1)
      }
      throw error
    }
  }

  // 获取分类列表
  async getCategories(baseUrl: string): Promise<Category[]> {
    const url = this.buildUrl(baseUrl, { ac: 'list' })
    const data = await this.requestWithRetry<{
      code: number
      class: Array<{ type_id: number; type_name: string }>
    }>(url)
    return data.class || []
  }

  // 获取影视列表
  async getVodList(
    baseUrl: string,
    params: {
      page?: number
      typeId?: number
      wd?: string
    } = {}
  ): Promise<PageData<VodListItem>> {
    const queryParams: Record<string, string> = { ac: 'list' }
    if (params.page) queryParams.pg = params.page.toString()
    if (params.typeId) queryParams.t = params.typeId.toString()
    if (params.wd) queryParams.wd = params.wd

    const url = this.buildUrl(baseUrl, queryParams)
    const data = await this.requestWithRetry<{
      code: number
      page: number
      pagecount: number
      total: number
      list: VodListItem[]
    }>(url)

    return {
      list: data.list || [],
      page: data.page || 1,
      pagecount: data.pagecount || 0,
      total: data.total || 0
    }
  }

  // 获取影视详情
  async getVodDetail(baseUrl: string, ids: number | number[]): Promise<VodDetail[]> {
    const idsStr = Array.isArray(ids) ? ids.join(',') : ids.toString()
    const url = this.buildUrl(baseUrl, { ac: 'detail', ids: idsStr })
    const data = await this.requestWithRetry<{
      code: number
      list: VodDetail[]
    }>(url)
    return data.list || []
  }

  // 批量获取详情（用于异步加载海报）
  async getVodDetailsBatch(baseUrl: string, ids: number[]): Promise<Map<number, VodDetail>> {
    const detailMap = new Map<number, VodDetail>()
    
    // 分批请求，每批20个
    const batchSize = 20
    for (let i = 0; i < ids.length; i += batchSize) {
      const batch = ids.slice(i, i + batchSize)
      try {
        const details = await this.getVodDetail(baseUrl, batch)
        details.forEach(detail => {
          detailMap.set(detail.vod_id, detail)
        })
      } catch (e) {
        console.error('批量获取详情失败:', e)
      }
    }
    
    return detailMap
  }
}

export const apiService = new ApiService()
