import { useT } from '@/i18n/provider'
import { BackLink } from '@/ui/controls/back-link'
import type { Section } from './sections'
import { useSite } from './site-provider'

export function CancelLink({ otherwise }: { otherwise: Section }) {
  const t = useT()
  const { base } = useSite()
  return <BackLink otherwise={`${base}/${otherwise}`}>{t('Cancel')}</BackLink>
}
