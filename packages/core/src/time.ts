import type { TFunc } from './i18n'

export function timeAgo(t: TFunc, isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return t('timeAgo.justNow')
  if (minutes < 60) return t('timeAgo.minutesAgo', { m: minutes })
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return t('timeAgo.hoursAgo', { h: hours })
  return t('timeAgo.daysAgo', { d: Math.floor(hours / 24) })
}
