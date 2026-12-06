# LeafCheck Regional

**Plant Health Classification and an Interactive Application**  
SUNY Brockport · Fall 2026 · Jacob and Demetre

**Release Repository:** [jacob-amey/LeafCheck](https://github.com/jacob-amey/LeafCheck)
**Original Work Repository:** [jacob-amey/LeafCheck](https://github.com/jacob-amey/ML-Final-Project) (dev and regional branches)

LeafCheck Regional is a locally hosted plant health classification application designed with Western New York agriculture in mind. A custom PyTorch CNN ensemble identifies supported crops and health conditions from leaf photographs, while a browser interface provides predictions, confidence scores, scan history, and crop and disease information.

| Supported crops | Classification labels | Dataset images | Validation accuracy | Macro F1 |
|---:|---:|---:|---:|---:|
| 25 | 125 | 83,982 | 92.17% | 0.7528 |

## Getting Started

**Requirements:** Python 3 compatible with the supplied dependencies, a modern web browser, and the complete regional model package. A dedicated GPU is not required for inference.

Clone the repository:

```bash
git clone https://github.com/jacob-amey/LeafCheck.git
cd LeafCheck
```

### macOS

From the project directory, launch the application:

```bash
open "Launch Regional Web App.command"
```

Alternatively, open the launcher in Finder. If its executable permission is missing, run:

```bash
chmod +x "Launch Regional Web App.command"
./"Launch Regional Web App.command"
```

### Windows

Use the included Windows launcher and follow its startup instructions. Native Windows execution has not yet been independently verified.

Open the local address displayed by the launcher and keep the Python server running while using the application. Press `Ctrl+C` in the server terminal to stop it.

If startup fails, check the Python installation, supplied dependency configuration, and availability of all four model checkpoints. If model files are distributed using Git LFS, run `git lfs pull` after cloning.

## Application Features

| Page | Function |
|---|---|
| **Check A Leaf** | Upload an image for automatic classification or narrow results by crop, crop group, or condition. |
| **History** | Review, search, and export previous scan metadata as JSON. |
| **Crop & Disease Guide** | Explore supported crops, symptoms, causes, and management information. |
| **About** | View model specifications, evaluation results, and download the primary checkpoint. |

Upload a clear leaf photograph (maximum 10 MiB and 25 megapixels), optionally select known plant information, and submit it for analysis. Filters narrow the displayed candidates without increasing their original model scores.

## Architecture

```mermaid
flowchart LR
    A[Browser frontend] --> B[Local Python HTTP server]
    B --> C[Image preprocessing]
    C --> D[Four-member CNN ensemble]
    D --> E[Score aggregation and class-prior adjustment]
    E --> A
```

- **Frontend:** HTML, CSS, and JavaScript in `web/`; handles navigation, uploads, filters, result presentation, educational content, and browser-local history.
- **Backend:** Python HTTP server; validates images, loads model weights, performs inference, and returns structured results.
- **Machine learning:** PyTorch; custom residual CNNs, test-time augmentation, ensemble averaging, and class-prior adjustment.

The server uses the local loopback interface. Images are processed locally, and scan history remains associated with the browser profile and local application address.

## Regional CNN

| Component | Specification |
|---|---|
| Architecture | Custom residual CNN, trained from random initialization in its training lineage |
| Ensemble | Four equally weighted members |
| Parameters | 714,677 per member; 2,858,708 total |
| Input | 224 × 224 RGB |
| Feature channels | 24, 48, 96, 192 |
| Layers | Residual convolutions, batch normalization, ReLU, global average pooling, dropout (0.2), linear output |
| Output | 125 crop–condition labels |
| Inference | Eight rotations/reflections per member; 32 model views per image |
| Class-prior adjustment | Training-frequency exponent of −0.35 |

Preprocessing corrects image orientation, converts to RGB, resizes and pads the image, and applies training-derived normalization. Training strategies include class-weighted loss, capture-quality augmentation, and label smoothing. Reproducing the deployed model requires all four checkpoints, the ordered class mapping, preprocessing configuration, and scoring policy—not just the primary checkpoint available on the About page.

## Dataset and Methodology

Regional crop selection was informed by the USDA 2022 Census of Agriculture, including a 14-county Western New York and Finger Lakes subset. The supported vocabulary represents 20 of its 25 leading acreage categories through crop aliases.

| Partition | Images | Groups |
|---|---:|---:|
| Training | 60,513 | 29,886 |
| Development validation | 15,497 | 6,446 |
| Reserved test | 7,972 | 3,059 |
| **Total** | **83,982** | **39,391** |

Recorded group IDs, file hashes, and orientation-invariant pixel hashes were checked for cross-partition overlap. Incomplete original capture metadata limits the independence these checks can establish.

## Results and Validation

### Grouped development validation

| Metric | Final ensemble |
|---|---:|
| Accuracy | **92.17%** (14,283/15,497) |
| Top-3 accuracy | 97.61% |
| Macro precision | 0.7522 |
| Macro recall | 0.7632 |
| Macro F1 | **0.7528** |
| Weighted F1 | 0.9219 |

Without class-prior adjustment, the same ensemble achieved 92.37% accuracy and 0.7486 macro F1. The deployed configuration trades a small amount of accuracy for improved macro F1 and recall. The reserved test partition was not used for these reported results.

### External evaluation

| Publisher cohort | Automatic accuracy | Macro F1 |
|---|---:|---:|
| Rice and cucumber | 18/98 (18.37%) | 0.2438 |
| Maize | 2/48 (4.17%) | 0.0690 |
| Grapevine | 7/72 (9.72%) | 0.1410 |

External results demonstrate substantial distribution shift; development accuracy is not an estimate of Western New York field accuracy.

**Software verification:** 20 Python HTTP tests and 7 JavaScript tests passed in the final release audit. Ten credited demonstration photos reproduced the recorded scores, with 7/10 automatic matches and 8/10 matches when the reference crop was supplied. A fresh browser automation run encountered a WebKit startup failure; native Windows testing remains outstanding.

## Reproducibility and Academic Materials

The companion project materials document the training and inference configurations, dataset manifest, source inventory, per-class metrics, confusion matrix, external evaluation, software tests, release checksums, proposal, final report, and presentation. The full raw and prepared datasets require instructor-approved access and confirmation of redistribution rights.

## Limitations and Future Work

LeafCheck is an educational screening prototype, not a confirmed disease diagnosis. Confidence scores are not guaranteed probabilities of correctness, and unsupported conditions may receive high scores. Future work includes independently labeled regional field data, better representation of rare diseases, confidence calibration, and improved out-of-distribution detection.

## Project Team and AI Disclosure

- **Jacob Amey:** Regional dataset, modeling, evaluation, and Python integration workstream.
- **Demetre:** Interface design and user workflow workstream.

OpenAI Codex assisted with dataset auditing, code development, training experiments, evaluation, testing, and academic documentation. Outputs were checked through source inspection, metric recomputation, artifact checksums, fresh inference, and application tests. Individual contributions and the complete AI tool inventory should be confirmed in the final course submission.

## References and Data Sources

- [1] Mohanty et al., *Using Deep Learning for Image-Based Plant Disease Detection*, 2016. [DOI](https://doi.org/10.3389/fpls.2016.01419)
- [2] Singh et al., *PlantDoc*, 2020. [DOI](https://doi.org/10.1145/3371158.3371196)
- [3] He et al., *Deep Residual Learning for Image Recognition*, 2016. [DOI](https://doi.org/10.1109/CVPR.2016.90)
- [4] Koh et al., *WILDS*, 2021. [Paper](https://proceedings.mlr.press/v139/koh21a.html)
- [5] Guo et al., *On Calibration of Modern Neural Networks*, 2017. [Paper](https://proceedings.mlr.press/v70/guo17a.html)
- [6] [USDA 2022 Census of Agriculture](https://www.nass.usda.gov/AgCensus/)

**External datasets:** [Dhan-Shomadhan rice](https://doi.org/10.17632/znsxdctwtt.1) · [Cucumber](https://doi.org/10.17632/y6d3z6f8z9.1) · [FieldMaizeLeaf-8](https://doi.org/10.5281/zenodo.22162541) · [Grapevine](https://doi.org/10.5281/zenodo.17343474)

**Referenced software:** [PyTorch source](https://github.com/pytorch/pytorch) · [PlantVillage research repository](https://github.com/spMohanty/PlantVillage-Dataset)

Third-party images, data, and software remain subject to their respective licenses. See the companion source inventory and report for additional credits and dataset details.
