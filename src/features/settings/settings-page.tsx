'use client'

import Link from 'next/link'
import { useState } from 'react'
import { everyDay } from '@/domain/reports/report'
import { useI18n } from '@/i18n/provider'
import { Cards } from '@/ui/page/cards'
import { FieldGroup, FormError } from '@/ui/controls/field'
import { Picker } from '@/ui/controls/picker'
import { Segmented } from '@/ui/controls/segmented'
import { CategoriesCard } from '../categories/categories-card'
import { ExportButton } from '../reports/export-button'
import { useSite } from '../site/site-provider'
import { useSave } from '../site/use-save'
import { EmailAlerts } from './email-alerts'
import './settings-page.css'

const LANGUAGES = [{ value: 'en', label: 'English' }, { value: 'th', label: 'ไทย' }] as const

export function SettingsPage() {
  const { t } = useI18n()
  return (
    <>
      <header className="page-head"><div><h1>{t('Settings')}</h1><p>{t('Categories, alerts, language and your data')}</p></div></header>
      <Cards className="settings">
        <CategoriesCard />
        <EmailAlerts languages={LANGUAGES} />
        <div className="stack settings-side" style={{ '--span': 5 }}>
          <LanguageAndSize />
          <CalendarAndDates />
          <YourData />
        </div>
      </Cards>
    </>
  )
}

function LanguageAndSize() {
  const { t } = useI18n()
  const { ledger: { profile } } = useSite() // prettier-ignore
  const { save, problem } = useSave()
  // shown at once, and back to what is saved when saving fails
  const [size, setSize] = useState<string | null>(null)
  const [language, setLanguage] = useState<string | null>(null)
  return (
    <section className="card is-roomy">
      <h2>{t('Language')}</h2>
      <p className="sub">{t('Changes every page. Your own notes stay as you typed them.')}</p>
      <Segmented
        label={t('Language')}
        options={[...LANGUAGES]}
        value={language ?? profile.language}
        onChange={(value) => {
          setLanguage(value)
          void save('chooseLanguage', { language: value }).then(() => setLanguage(null))
        }}
      />
      <hr />
      <h2>{t('Size')}</h2>
      <p className="sub">{t('Small fits more on the screen. Large is easier to read.')}</p>
      <Segmented
        label={t('Size')}
        options={[{ value: 'small', label: t('Small') }, { value: 'large', label: t('Large') }]}
        value={size ?? profile.ui_size}
        onChange={(value) => {
          setSize(value)
          void save('chooseSize', { size: value }).then(() => setSize(null))
        }}
      />
      <FormError>{problem()}</FormError>
    </section>
  )
}

function YourData() {
  const { t } = useI18n()
  const { base, ledger, today } = useSite()
  return (
    <section className="card is-roomy your-data">
      <h2>{t('Your data')}</h2>
      <p className="sub">{t('Bring in entries you already have, or take a copy of all of them.')}</p>
      <div className="row"><Link className="button" href={`${base}/import`}>{t('Import')}</Link><ExportButton range={everyDay(ledger, today)} /></div>
    </section>
  )
}

const MONTH_STARTS = Array.from({ length: 28 }, (_, i) => i + 1)
function CalendarAndDates() {
  const { t, dates } = useI18n()
  const { ledger: { profile } } = useSite() // prettier-ignore
  const { save, isSaving, problem } = useSave()
  return (
    <section className="card is-roomy">
      <h2>{t('Calendar and dates')}</h2>
      <div className="form-grid">
        <FieldGroup label={t('Week starts on')}>
          {() => <Picker label={t('Week starts on')} disabled={isSaving} value={profile.week_start_day} onChange={(day) => void save('chooseWeekStart', { day })} options={([1, 0] as const).map((day) => ({ value: day, label: dates.weekdayName(day) }))} />}
        </FieldGroup>
        <FieldGroup label={t('Month starts on')}>
          {() => <Picker label={t('Month starts on')} disabled={isSaving} value={profile.month_start_day} onChange={(day) => void save('chooseMonthStart', { day })} options={MONTH_STARTS.map((day) => ({ value: day, label: t('Day {day}', { day }) }))} />}
        </FieldGroup>
      </div>
      <FormError>{problem()}</FormError>
    </section>
  )
}
