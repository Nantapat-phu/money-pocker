import type { Translate } from '@/i18n/translate'

export const countText = (t: Translate, count: number) => (count === 1 ? t('1 entry') : t('{count} entries', { count }))
