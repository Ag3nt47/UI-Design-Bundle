"""Rebuild the static, offline gallery and machine-readable collection index."""
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parents[1]
NAMES = {
    "angerona": "Angerona",
    "optimus": "Optimus",
    "palamedes": "Palamedes",
    "glass-tv": "GlassOS",
    "consilium": "Consilium",
}
DESCRIPTIONS = {
    "angerona": "Cyan security workbench · holographic orb · mask reveal · live telemetry art",
    "optimus": "Cyber maintenance console · starfield · reverse close · ring and character loaders",
    "palamedes": "Math instrument · Cyber / Slate / CRT · power sequence · screen and orbit effects",
    "glass-tv": "GlassOS 0.1.78 · Under the Sea · TV themes · energy volume · Wi-Fi keyboard · Screen Share · loading icon · sliding notices · offline update fixtures",
    "consilium": "Update action orbit · cascading project picker · GlassOS, Netrunner HUD and Retro84 CRT identities · theme-aware release-build badge",
}

def write_crlf(path, content):
    """Keep generated artifacts stable with the repository's CRLF format."""
    path.write_bytes(content.replace("\r\n", "\n").replace("\n", "\r\n").encode("utf-8"))

def main():
    projects = []
    media = []
    for key, name in NAMES.items():
        base = ROOT / "projects" / key
        manifest = json.loads((base / "extraction-manifest.json").read_text(encoding="utf-8-sig"))
        entries = manifest.get("files", manifest.get("entries", []))
        project = {"id": key, "name": name, "description": DESCRIPTIONS[key],
                   "readme": f"projects/{key}/README.md", "sourceFiles": len(entries),
                   "sourceBytes": sum(item.get("bytes", 0) for item in entries),
                   "effects": json.loads((base / "effects.json").read_text(encoding="utf-8-sig")),
                   "tokens": json.loads((base / "design-tokens.json").read_text(encoding="utf-8-sig"))}
        projects.append(project)
        if manifest.get("sourceVersion"):
            project["sourceVersion"] = manifest["sourceVersion"]
        for folder in (base / "media", base / "reference"):
            if folder.is_dir():
                for file in sorted(folder.rglob("*")):
                    if file.suffix.lower() in {".png", ".jpg", ".webp", ".gif", ".mp4", ".webm"}:
                        media.append({"project": key, "path": file.relative_to(ROOT).as_posix(),
                                      "label": file.stem.replace("-", " ").replace("_", " "),
                                      "kind": "video" if file.suffix.lower() in {".mp4", ".webm"} else "image",
                                      "provenance": "See project README and original media manifest"})
    for folder in (ROOT / "docs/screenshots", ROOT / "docs/animations"):
        if folder.is_dir():
            for file in sorted(folder.iterdir()):
                key = next((key for key in NAMES if file.name.startswith(key)), "palamedes")
                if file.suffix.lower() in {".png", ".gif", ".webp", ".mp4", ".webm"}:
                    # The mirrored Optimus cover also appears in the original references.
                    if file.name == "optimus.png":
                        continue
                    media.append({"project": key, "path": file.relative_to(ROOT).as_posix(),
                                  "label": file.stem.replace("-", " "),
                                  "kind": "video" if file.suffix.lower() in {".mp4", ".webm"} else "image",
                                  "provenance": "New UI-only capture; see docs/VALIDATION.md"})
    catalog = {"snapshotDate": "2026-12-12", "projects": projects, "media": media}
    write_crlf(ROOT / "catalog.json", json.dumps(catalog, indent=2) + "\n")
    template = (ROOT / "gallery/template.html").read_text(encoding="utf-8")
    encoded = json.dumps(catalog, ensure_ascii=False).replace("</", "<\\/")
    write_crlf(ROOT / "gallery/index.html", template.replace("/* COLLECTION_DATA */", encoded))
    print(f"Built catalog for {len(projects)} projects and {len(media)} media references")

if __name__ == "__main__":
    main()
