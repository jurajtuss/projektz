import path from "node:path";

export default function (config) {
  config.addPassthroughCopy("src/assets");
  config.addFilter("relativeTo", (target, current) => {
    if (!target.startsWith("/")) return target;
    const relative = path.posix.relative(current, target) || ".";
    return target.endsWith("/") ? relative + "/" : relative;
  });
  return { dir: { input: "src", includes: "_includes", output: "dist" } };
}
