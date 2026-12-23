import { join, resolve } from "node:path";
import { createBuild } from "./index.js";
import { findLayoutRoot } from "./layout.js";
import { slideSourceFiles } from "./slides.js";
import { registryFiles } from "./bibliography.js";
import { localizationFiles } from "./localization-files.js";

const sourcesFor = file => [...slideSourceFiles(file), ...registryFiles(file)];

/**
 * Ready Vite adapter; no Vite runtime import and no Astro requirement.
 * @param {import("./index.js").BuildOptions} [options]
 */
export default function cracktro(options = {}) {
  let build;
  return {
    name: "cracktro-metadata",
    enforce: "pre",
    configResolved(config) {
      const viteRoot = resolve(config.root);
      build = createBuild({
        ...options,
        root: options.root ?? (findLayoutRoot(viteRoot) || viteRoot),
        publicDir: options.publicDir ?? (config.publicDir === false || config.publicDir === "" ? false : resolve(viteRoot, config.publicDir)),
        base: options.base ?? config.base,
        outDir: options.outDir ?? resolve(viteRoot, config.build.outDir),
      });
    },
    async buildStart() {
      await build.validate();
      for (const file of sourcesFor(build.config.slidesFile)) this.addWatchFile(file);
      for (const file of localizationFiles(build.config.deck)) this.addWatchFile(file);
      if (build.config.ontology) this.addWatchFile(build.config.ontology);
      this.addWatchFile(build.config.indexFile);
    },
    async configureServer(server) {
      await build.validate();
      const clientUrl = `${build.config.base}@vite/client`.replace(/[&"<]/g, char => ({ "&": "&amp;", '"': "&quot;", "<": "&lt;" })[char]);
      const client = `<script type="module" src="${clientUrl}"></script>`;
      // Only add Vite's reload listener: transforming this public HTML would rewrite its static asset URLs.
      server.middlewares.use(build.createMiddleware(html => {
        if (/<head\b[^>]*>/i.test(html)) return html.replace(/<head\b[^>]*>/i, head => `${head}\n${client}`);
        if (/<html\b[^>]*>/i.test(html)) return html.replace(/<html\b[^>]*>/i, tag => `${tag}\n<head>${client}</head>`);
        return html.replace(/^(\s*<!doctype\b[^>]*>\s*)?/i, prefix => `${prefix}${client}\n`);
      }));
      let sources = sourcesFor(build.config.slidesFile);
      let resources = localizationFiles(build.config.deck);
      const manifest = join(build.config.deck, "localization.json");
      server.watcher.add([...sources, build.config.indexFile]);
      server.watcher.add([manifest, ...resources]);
      if (build.config.ontology) server.watcher.add(build.config.ontology);
      const reload = file => {
        if (file === manifest) {
          try {
            resources = localizationFiles(build.config.deck);
            server.watcher.add(resources);
          } catch (error) {
            server.config.logger.error(error.message);
          }
        }
        if (file === build.config.slidesFile) {
          try {
            sources = sourcesFor(file);
            if (sources.length > 1) server.watcher.add(sources.slice(1));
          } catch (error) {
            server.config.logger.error(error.message);
          }
        }
        if (sources.includes(file) || resources.includes(file) || file === manifest ||
            file === build.config.indexFile || file === build.config.ontology) {
          server.ws.send({ type: "full-reload", path: `${build.config.base}${build.config.page}` });
        }
      };
      const events = ["change", "add", "unlink"];
      for (const event of events) server.watcher.on(event, reload);
      server.httpServer?.once("close", () => {
        for (const event of events) server.watcher.off(event, reload);
      });
    },
    async writeBundle() {
      await build.write();
    },
  };
}
