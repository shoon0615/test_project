import { readdirSync } from 'node:fs'
import { defineConfig } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypescript from 'eslint-config-next/typescript'

const features = readdirSync(new URL('./src/features/', import.meta.url), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)

const clientBoundary = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      server: '클라이언트는 서버 전용 모듈 대신 공개 모델이나 브라우저 API를 사용해야 합니다.'
    }
  },
  create(context) {
    let client = false
    return {
      Program(node) {
        client = node.body.some((statement) => statement.directive === 'use client')
      },
      ImportDeclaration(node) {
        if (
          client &&
          (/\/server(?:\/|$)/.test(node.source.value) || node.source.value === '@/config/server')
        ) {
          context.report({ node, messageId: 'server' })
        }
      },
      ImportExpression(node) {
        if (
          client &&
          typeof node.source.value === 'string' &&
          (/\/server(?:\/|$)/.test(node.source.value) || node.source.value === '@/config/server')
        ) {
          context.report({ node, messageId: 'server' })
        }
      }
    }
  }
}

export default defineConfig([
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      '.bkit-codex/**',
      '.agents/**',
      '.codex/**',
      'test-results/**',
      'playwright-report/**',
      'next-env.d.ts',
      'src/generated/**'
    ]
  },
  ...nextVitals,
  ...nextTypescript,
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { architecture: { rules: { 'client-boundary': clientBoundary } } },
    settings: { 'import/resolver': { typescript: { project: './tsconfig.json' } } },
    rules: {
      'architecture/client-boundary': 'error',
      'import/no-cycle': ['error', { ignoreExternal: true, disableScc: true }],
      'import/no-restricted-paths': [
        'error',
        {
          zones: [
            {
              target: './src/common',
              from: ['./src/features', './src/app', './src/domain', './src/config']
            },
            {
              target: './src/domain',
              from: ['./src/features', './src/app', './src/common/components']
            },
            {
              target: './src/config',
              from: ['./src/features', './src/app', './src/domain', './src/common']
            },
            { target: './src/features', from: './src/app' },
            ...features.map((feature) => ({
              target: `./src/features/${feature}`,
              from: './src/features',
              except: [`./${feature}`]
            }))
          ]
        }
      ]
    }
  }
])
