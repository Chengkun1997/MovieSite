// 分类
export interface Category {
  type_id: number
  type_name: string
}

// 影视列表项
export interface VodListItem {
  vod_id: number
  vod_name: string
  type_id: number
  type_name: string
  vod_time: string
  vod_remarks: string
  vod_play_from: string
}

// 影视详情
export interface VodDetail {
  vod_id: number
  vod_name: string
  type_name: string
  vod_pic: string
  vod_content: string
  vod_actor: string
  vod_director: string
  vod_play_from: string
  vod_play_url: string
  vod_time: string
}

// 播放源
export interface PlaySource {
  name: string
  episodes: Episode[]
}

// 剧集
export interface Episode {
  name: string
  url: string
}

// 分页数据
export interface PageData<T> {
  list: T[]
  page: number
  pagecount: number
  total: number
}
