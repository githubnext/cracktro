import { readdirSync } from "node:fs";
import { join } from "node:path";
import { isMain } from "./is-main.mjs";

const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function discoverAddons(root = process.cwd()) {
  const paths = [];
  function entries(dir) {
    try {
      return readdirSync(join(root, dir), { withFileTypes: true });
    } catch (error) {
      if (error.code === "ENOENT") return [];
      throw error;
    }
  }

  // Check each directory component so discovery never follows a linked provider or pack.
  function directories(dir, matches) {
    return entries(dir)
      .filter(entry => entry.isDirectory() && matches(entry.name))
      .map(entry => dir ? `${dir}/${entry.name}` : entry.name);
  }

  function collect(base) {
    for (const pack of directories(base, name => name === "cracktro")) {
      for (const addons of directories(pack, name => name === "addons")) {
        for (const kind of directories(addons, name => slug.test(name))) {
          for (const file of entries(kind)) {
            if (file.isFile() && file.name.endsWith(".md") && slug.test(file.name.slice(0, -3))) {
              paths.push(`${kind}/${file.name}`);
            }
          }
        }
      }
    }
  }

  for (const host of directories("", name => [".agents", ".github", ".claude"].includes(name))) {
    if (host === ".github") collect(host);
    for (const skills of directories(host, name => name === "skills")) {
      for (const provider of directories(skills, name => slug.test(name))) {
        if (entries(provider).some(entry => entry.isFile() && entry.name === "SKILL.md")) {
          collect(provider);
        }
      }
    }
  }
  return paths.sort();
}

if (isMain(import.meta.url)) console.log(JSON.stringify(discoverAddons()));
