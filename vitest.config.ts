import { defineConfig } from 'vitest/config'

const alias = { '@': new URL('./src', import.meta.url).pathname }

export default defineConfig({
  test: {
    projects: [
      { resolve: { alias }, test: { name: 'unit', include: ['tests/unit/**/*.test.{ts,tsx}'] } },
      {
        resolve: { alias },
        test: { name: 'db', include: ['tests/db/**/*.test.ts'], globalSetup: 'tests/db/setup.ts', fileParallelism: false },
      },
    ],
  },
})
