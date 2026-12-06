import { defineConfig, type Plugin } from "vite"
import pkg from "./package.json"
import { PageReader } from "./netlify/edge-functions/read-page.js"

/** The page reader the site serves as an edge function (netlify/edge-functions/read-page.ts), served here at the same path, so
 * that drafting from a case page can be tried on the dev server. */
const readPage: Plugin = {
  name: "read-page",
  configureServer(server) {
    server.middlewares.use(PageReader.PATH, (request, response) => {
      void PageReader.handle(new Request(new URL(request.originalUrl ?? request.url ?? "", "http://localhost"), { method: request.method }))
        .then(async answer => {
          response.statusCode = answer.status
          if (!answer.ok) server.config.logger.warn(`[read-page] ${answer.status} ${await answer.clone().text()} for ${request.url}`)
          answer.headers.forEach((value, name) => response.setHeader(name, value))
          response.end(await answer.text())
        })
    })
  }
}

export default defineConfig({
  base: "./",
  plugins: [readPage],
  server: {
    // Honours PORT so a harness that assigns one gets the server it asked for. Left undefined
    // otherwise, which is Vite's own 5173: hardcoding a port here would be the same mistake as
    // hardcoding one in .claude/launch.json, where it stopped a second session from ever running
    // this server at all.
    port: process.env.PORT ? Number(process.env.PORT) : undefined
  },
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version)
  },
  build: {
    target: "es2022"
  },
  test: {
    environment: "jsdom",
    include: ["test/**/*.test.ts"],
    setupFiles: ["test/setup.ts"],
    // Only bounds how long a FAILING test takes. The suite runs every file at once, and under that
    // load an editor test that takes one second alone has taken more than five, the default.
    testTimeout: 30_000,
    // The same for the hooks, whose default (10 s) a test that blocks the worker carries over: the schema's first validation of a
    // recording with thousands of keyframes takes 13 s of V8 compiling ajv's validator (see SightingJsonSchema.test.ts).
    hookTimeout: 30_000
  }
})
