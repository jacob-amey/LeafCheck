"""Replay the bundled demo photos and write results for the exact deployed model."""

import argparse
import csv
from datetime import datetime, timezone
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import torch
import server


def replay():
    torch.set_num_threads(4)
    predictor = server.load_model()
    with (server.DEMO_PHOTOS / "Sources.csv").open(newline="", encoding="utf-8-sig") as stream:
        sources = list(csv.DictReader(stream))
    records = []
    for source in sources:
        photo = server.DEMO_PHOTOS / source["filename"]
        if server.sha256(photo) != source["sha256"]:
            raise ValueError(f"Demo photo checksum changed: {photo.name}")
        prediction = predictor.predict(photo)
        ranking = sorted(prediction["class_scores"].items(), key=lambda item: -item[1])
        crop = source["label"].split("__", 1)[0]
        guided = [(label, score) for label, score in ranking if label.startswith(crop + "__")]
        records.append({
            "filename": photo.name,
            "sha256": source["sha256"],
            "source_label": source["label"],
            "automatic_label": prediction["label"],
            "automatic_score": prediction["score"],
            "automatic_correct": prediction["label"] == source["label"],
            "known_crop_label": guided[0][0],
            "known_crop_score": guided[0][1],
            "known_crop_correct": guided[0][0] == source["label"],
            "top_three": [{"label": label, "score": score} for label, score in ranking[:3]],
        })
    report = {
        "generated_at_utc": datetime.now(timezone.utc).isoformat(),
        "model_version": predictor.metadata["model_version"],
        "recipe": predictor.artifact["selected"],
        "checkpoint_sha256": server.CHECKPOINT_SHA256,
        "manifest_sha256": server.MANIFEST_SHA256,
        "note": "Demonstration replay only; not an independent accuracy estimate. Sources.csv and filename tiers describe the original source run.",
        "photos": records,
    }
    output = server.DEMO_PHOTOS / "Current Model Results.json"
    output.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    fields = [key for key in records[0] if key != "top_three"]
    with (server.DEMO_PHOTOS / "Current Model Results.csv").open("w", newline="", encoding="utf-8") as stream:
        writer = csv.DictWriter(stream, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(records)
    lines = [
        "# LeafCheck Regional Demo Photos", "",
        "Use these photos to rehearse the app with the bundled model. Original credits, licenses, source labels, and study outcomes remain in `Sources.csv`.", "",
        "**Filename tiers and scores in Sources.csv belong to the original study run. Use the current results below for this app.**", "",
        f"Model: `{report['model_version']}` · recipe: `{report['recipe']}`.",
        f"Primary checkpoint SHA-256: `{report['checkpoint_sha256']}`.", "",
        "| Photo | Source label | Automatic match | Score | Matches source label? | With known crop |",
        "|---|---|---|---:|---|---|",
    ]
    for row in records:
        lines.append(f"| {row['filename']} | {row['source_label']} | {row['automatic_label']} | {row['automatic_score']:.1%} | {'Yes' if row['automatic_correct'] else 'No'} | {row['known_crop_label']} ({row['known_crop_score']:.1%}) |")
    lines += ["", report["note"], "", "To refresh these files after a verified model update, run:", "", "```sh", ".venv/bin/python -B scripts/refresh_demo_results.py", "```", "", "On Windows, use `.\\.venv\\Scripts\\python.exe -B scripts\\refresh_demo_results.py`.", ""]
    (server.DEMO_PHOTOS / "README.md").write_text("\n".join(lines), encoding="utf-8")
    print(f"Replayed {len(records)} photos. Wrote the current JSON, CSV, and README results in {server.DEMO_PHOTOS.name}.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.parse_args()
    replay()
