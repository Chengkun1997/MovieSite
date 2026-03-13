import type { PlaySource, Episode } from '@/types'

/**
 * 解析播放地址
 * 格式: 集数$播放地址#集数$播放地址
 * 多播放源用 $$$ 分隔
 */
export function parsePlaySources(playFrom: string, playUrl: string): PlaySource[] {
  if (!playFrom || !playUrl) return []

  const fromNames = playFrom.split('$$$')
  const urlParts = playUrl.split('$$$')

  const sources: PlaySource[] = []

  for (let i = 0; i < urlParts.length; i++) {
    const episodes = parseEpisodes(urlParts[i])
    const hasM3u8 = episodes.some(ep => ep.url.toLowerCase().includes('.m3u8'))
    const isM3u8Source = fromNames[i]?.toLowerCase().includes('m3u8') || hasM3u8

    // 优先返回m3u8格式的播放源
    sources.push({
      name: fromNames[i] || `播放源${i + 1}`,
      episodes: episodes
    })
  }

  // 按m3u8优先排序
  return sources.sort((a, b) => {
    const aHasM3u8 = a.episodes.some(ep => ep.url.toLowerCase().includes('.m3u8'))
    const bHasM3u8 = b.episodes.some(ep => ep.url.toLowerCase().includes('.m3u8'))
    return Number(bHasM3u8) - Number(aHasM3u8)
  })
}

/**
 * 解析单播放源的剧集列表
 * 格式: 第1集$url#第2集$url
 */
function parseEpisodes(urlStr: string): Episode[] {
  if (!urlStr) return []

  const episodes: Episode[] = []
  const parts = urlStr.split('#')

  for (const part of parts) {
    const separatorIndex = part.lastIndexOf('$')
    if (separatorIndex > 0) {
      const name = part.substring(0, separatorIndex)
      const url = part.substring(separatorIndex + 1)
      if (url) {
        episodes.push({ name: name.trim(), url: url.trim() })
      }
    }
  }

  return episodes
}

/**
 * 格式化时间
 */
export function formatTime(timeStr: string): string {
  if (!timeStr) return ''
  try {
    const date = new Date(timeStr)
    return date.toLocaleDateString('zh-CN')
  } catch {
    return timeStr
  }
}

/**
 * 格式化演员信息
 */
export function formatActors(actorStr: string): string {
  if (!actorStr) return '暂无'
  const actors = actorStr.split(/[,，]/).filter(a => a.trim())
  if (actors.length > 5) {
    return actors.slice(0, 5).join(' ') + ' 等'
  }
  return actors.join(' ') || '暂无'
}
