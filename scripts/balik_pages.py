"""Vytvorí ZIP pre priame nahratie zostaveného webu cez Cloudflare Pages."""

import argparse
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile


def package(root: Path, output: Path) -> None:
    dist = root / "dist"
    for required in ("index.html", "_routes.json", "_redirects", "sitemap.xml"):
        if not (dist / required).is_file():
            raise SystemExit(f"V dist/ chýba {required}. Najprv spusti npm run build.")
    if output.resolve().is_relative_to(dist.resolve()):
        raise SystemExit("Výstupný ZIP ulož mimo dist/.")

    source = (root / "functions/_middleware.js").read_text(encoding="utf-8")
    imports, body = source.split("\n", 1)
    if imports != 'import lists from "../paginacia.json" with { type: "json" };':
        raise SystemExit("Zmenil sa import smerovania. Pred vydaním aktualizuj balenie.")
    lists = json.loads((root / "paginacia.json").read_text(encoding="utf-8"))
    worker = "const lists=" + json.dumps(lists, separators=(",", ":")) + ";\n"
    worker += body.replace("export function onRequest", "function onRequest")
    worker += """
export default {
  fetch(request, env) {
    return onRequest({ request, env, next: () => env.ASSETS.fetch(request) });
  }
};
"""
    with TemporaryDirectory(dir=output.parent) as directory:
        archive = Path(directory) / "pages.zip"
        with ZipFile(archive, "w", ZIP_DEFLATED) as bundle:
            for asset in sorted(dist.rglob("*")):
                if asset.is_file():
                    bundle.write(asset, asset.relative_to(dist))
            bundle.writestr("_worker.js", worker)
        archive.replace(output)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="Cesta výsledného ZIP-u")
    args = parser.parse_args()
    package(Path(__file__).resolve().parents[1], args.output)
