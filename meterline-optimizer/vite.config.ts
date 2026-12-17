import react from '@vitejs/plugin-react'
import type { IncomingMessage } from 'node:http'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { defineConfig, loadEnv, type Plugin } from 'vite'

const API_ROUTES = new Map([
  ['/api/parse-workload', '/api/parse-workload.ts'],
  ['/api/price-alert', '/api/price-alert.ts'],
  ['/api/save-report', '/api/save-report.ts'],
  ['/api/report', '/api/report.ts'],
  ['/api/share-report', '/api/share-report.ts'],
])

const MAX_LOCAL_API_BODY_BYTES = 16 * 1024

class InvalidJsonRequestBodyError extends Error {
  constructor() {
    super('Request body must be valid JSON.')
  }
}

class RequestBodyTooLargeError extends Error {
  constructor() {
    super('Request body is too large.')
  }
}

async function readJsonBody(request: IncomingMessage) {
  const chunks: Buffer[] = []
  let totalBytes = 0

  for await (const chunk of request) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    totalBytes += bytes.byteLength
    if (totalBytes > MAX_LOCAL_API_BODY_BYTES) {
      throw new RequestBodyTooLargeError()
    }
    chunks.push(bytes)
  }

  if (totalBytes === 0) return undefined
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown
  } catch {
    throw new InvalidJsonRequestBodyError()
  }
}

function localServerlessApi(): Plugin {
  return {
    name: 'meterline-local-serverless-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const requestUrl = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`)
        const path = requestUrl.pathname
        const publicReportId = path.match(/^\/report\/([a-f\d]{24})$/i)?.[1]
        const modulePath = publicReportId
          ? '/api/share-report.ts'
          : API_ROUTES.get(path)
        if (!modulePath) {
          next()
          return
        }

        void (async () => {
          try {
            const body = await readJsonBody(request)
            const requestAdapter = Object.assign(request, {
              body,
              query: Object.fromEntries([
                ...requestUrl.searchParams.entries(),
                ...(publicReportId ? [['id', publicReportId] as const] : []),
              ]),
              cookies: {},
            }) as unknown as VercelRequest
            const responseAdapter = Object.assign(response, {
              status(statusCode: number) {
                response.statusCode = statusCode
                return response
              },
              json(payload: unknown) {
                response.setHeader('Content-Type', 'application/json; charset=utf-8')
                response.end(JSON.stringify(payload))
                return response
              },
              send(payload: string | Buffer) {
                response.end(payload)
                return response
              },
            }) as unknown as VercelResponse
            const routeModule = await server.ssrLoadModule(modulePath)
            if (typeof routeModule.default !== 'function') {
              throw new TypeError(`API module ${modulePath} has no default handler.`)
            }

            await routeModule.default(requestAdapter, responseAdapter)
            if (!response.writableEnded) {
              response.statusCode = 204
              response.end()
            }
          } catch (error) {
            if (response.writableEnded) return
            const statusCode =
              error instanceof InvalidJsonRequestBodyError
                ? 400
                : error instanceof RequestBodyTooLargeError
                  ? 413
                  : 500
            if (statusCode === 500) console.error(`Local API route failed: ${path}`, error)
            response.statusCode = statusCode
            response.setHeader('Content-Type', 'application/json; charset=utf-8')
            response.end(
              JSON.stringify({
                error:
                  statusCode === 400
                    ? 'Request body must be valid JSON.'
                    : statusCode === 413
                      ? 'Request body is too large.'
                      : 'Local API route failed.',
              }),
            )
          }
        })().catch(next)
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const localEnv = loadEnv(mode, process.cwd(), 'GEMINI_')
  const mongoEnv = loadEnv(mode, process.cwd(), 'MONGO_')
  const publicSiteEnv = loadEnv(mode, process.cwd(), 'NEXT_PUBLIC_SITE_URL')
  if (!process.env.GEMINI_API_KEY && localEnv.GEMINI_API_KEY) {
    process.env.GEMINI_API_KEY = localEnv.GEMINI_API_KEY
  }
  if (!process.env.MONGO_URI && mongoEnv.MONGO_URI) {
    process.env.MONGO_URI = mongoEnv.MONGO_URI
  }
  if (!process.env.NEXT_PUBLIC_SITE_URL && publicSiteEnv.NEXT_PUBLIC_SITE_URL) {
    process.env.NEXT_PUBLIC_SITE_URL = publicSiteEnv.NEXT_PUBLIC_SITE_URL
  }

  return {
    devtools: {
      // Remove this `apply` property to enable devtools for build as well
      apply: 'serve',
    },
    plugins: [react(), localServerlessApi()],
  }
})
