import type { ForecastStore } from '@/features/forecast/round'
import { ledgerOf, type Call } from './call'
import { rowToBaht } from './money-columns'

export const forecastStore = (call: Call): ForecastStore => ({
  waiting: async (today) => (await call('forecast_waiting', { today })) as string[],
  ledgerOf: ledgerOf(call),
  save: async (user, forecast) => void (await call('save_forecast', { owner: user, forecast: rowToBaht(forecast) })),
})
