# LeafCheck Regional Demo Photos

Use these photos to rehearse the app with the bundled model. Original credits, licenses, source labels, and study outcomes remain in `Sources.csv`.

**Filename tiers and scores in Sources.csv belong to the original study run. Use the current results below for this app.**

Model: `leafcheck125-regional-v1` · recipe: `capture_quality_ensemble4_prior035`.
Primary checkpoint SHA-256: `63ebd4ede4cfbff1aefe7a3a30c8ac1dd8f0d86e6a1d73b1d56feb4ac7acce6c`.

| Photo | Source label | Automatic match | Score | Matches source label? | With known crop |
|---|---|---|---:|---|---|
| 01-high-soybean-downy-mildew.jpg | soybean__downy_mildew | soybean__downy_mildew | 98.0% | Yes | soybean__downy_mildew (98.0%) |
| 02-high-carrot-alternaria-leaf-blight.jpg | carrot__alternaria_leaf_blight | carrot__alternaria_leaf_blight | 99.6% | Yes | carrot__alternaria_leaf_blight (99.6%) |
| 03-high-corn-smut.jpg | corn__smut | corn__smut | 80.2% | Yes | corn__smut (80.2%) |
| 04-high-peach-leaf-curl.jpg | peach__leaf_curl | peach__leaf_curl | 79.2% | Yes | peach__leaf_curl (79.2%) |
| 05-high-strawberry-leaf-scorch.jpg | strawberry__leaf_scorch | strawberry__leaf_scorch | 51.3% | Yes | strawberry__leaf_scorch (51.3%) |
| 06-medium-cucumber-bacterial-wilt.jpg | cucumber__bacterial_wilt | cucumber__bacterial_wilt | 70.6% | Yes | cucumber__bacterial_wilt (70.6%) |
| 07-medium-wheat-septoria-blotch.jpg | wheat__septoria_blotch | wheat__septoria_blotch | 67.3% | Yes | wheat__septoria_blotch (67.3%) |
| 08-medium-tomato-yellow-leaf-curl-virus.jpg | tomato__yellow_leaf_curl_virus | zucchini__yellow_mosaic_virus | 50.5% | No | tomato__yellow_leaf_curl_virus (26.6%) |
| 09-low-apple-black-rot.jpg | apple__black_rot | grape__leaf_spot | 42.1% | No | apple__rust (23.6%) |
| 10-low-bell-pepper-frogeye-leaf-spot.jpg | bell_pepper__frogeye_leaf_spot | bell_pepper__bacterial_spot | 24.2% | No | bell_pepper__bacterial_spot (24.2%) |

Demonstration replay only; not an independent accuracy estimate. Sources.csv and filename tiers describe the original source run.

To refresh these files after a verified model update, run:

```sh
.venv/bin/python -B scripts/refresh_demo_results.py
```

On Windows, use `.\.venv\Scripts\python.exe -B scripts\refresh_demo_results.py`.
