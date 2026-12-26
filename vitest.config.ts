import { svelteTesting } from '@testing-library/svelte/vite'
import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      coverage: { provider: 'v8', include: ['src/**', 'worker/**'], reporter: ['text-summary', 'html', 'lcov'] },
      projects: [
        {
          extends: true,
          plugins: [svelteTesting()],
          test: { name: 'page', environment: 'jsdom', include: ['tests/**/*.test.ts'], exclude: ['tests/search.test.ts'], setupFiles: ['tests/setup.ts'] },
        },
        // What the build and the Worker do: Svelte renders to HTML there, without a browser.
        { extends: true, test: { name: 'search', environment: 'node', include: ['tests/search.test.ts'] } },
      ],
    },
  }),
)
