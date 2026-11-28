# Spatial AI Digital Twin for Human-Centric Industrial Operations

**Domain:** Industrial AI · Computer Vision · Spatial Computing · Reinforcement Learning  
**Repository:** https://github.com/Emperor2004/Spatial-AI-Digital-Twin

## Overview

The **Spatial AI Digital Twin for Human-Centric Industrial Operations** explores how computer vision, spatial reconstruction, and reinforcement learning can support worker-safety analysis in industrial environments.

The project focuses on transforming conventional camera footage into a structured representation of an industrial workspace. The pipeline combines worker and object detection, multi-object tracking, segmentation, depth-based spatial reconstruction, and reinforcement-learning-based safety-policy experimentation.

The motivating use case is worker safety during industrial polishing operations, aligned with the human-centric objectives of **Industry 5.0**.

## Problem statement

Industrial environments contain workers, machines, tools, and changing operational conditions. A conventional 2D video stream captures visual activity, but does not automatically provide a consistent spatial representation or a structured basis for evaluating safety conditions.

This project investigates a pipeline that can:

1. Detect workers and relevant objects in video frames.
2. Associate detections over time to maintain object identities.
3. Generate segmentation masks for relevant objects or regions.
4. Estimate depth and construct 3D point-cloud representations.
5. Represent entities and safety conditions as structured spatial states.
6. Experiment with a Proximal Policy Optimization (PPO) model for safety-policy evaluation.
7. Present analysis outputs through a web dashboard.

## System architecture

```mermaid
flowchart TD
    A[Industrial video / datasets] --> B[Frame extraction and preprocessing]
    B --> C[YOLO object detection]
    C --> D[ByteTrack multi-object tracking]
    C --> E[SAM segmentation]
    D --> F[Scene and object state]
    E --> F
    F --> G[Depth estimation / depth maps]
    G --> H[3D point-cloud representation]
    H --> I[Spatial state and safety features]
    I --> J[PPO safety-policy experiments]
    I --> K[Analytics and event outputs]
    J --> K
    K --> L[Python API backend]
    L --> M[React dashboard]
```

## Technology stack

| Technology | Purpose |
|---|---|
| YOLO | Detect workers and relevant objects in video frames |
| ByteTrack | Associate detections across video frames |
| Segment Anything Model (SAM) | Generate object and region segmentation masks |
| Depth maps / depth estimation | Support scene geometry estimation |
| 3D point clouds | Represent estimated spatial geometry |
| PPO / CleanRL | Experiment with reinforcement-learning-based safety policies |
| Python, FastAPI / Flask | Backend processing and API services |
| React | Dashboard and visualization interface |

## Core components

### 1. Computer vision

YOLO-based object detection identifies workers and relevant objects in industrial video. Detection outputs provide class labels, confidence values, and bounding-box coordinates.

### 2. Multi-object tracking

ByteTrack associates detections across frames to maintain track identities and represent movement over time.

### 3. Image segmentation

The Segment Anything Model (SAM) supports object and region segmentation, providing pixel-level masks for selected scene elements.

### 4. Spatial reconstruction

Depth maps and point clouds support the conversion of image-space observations into a 3D representation of the industrial environment. Camera calibration and coordinate-frame consistency are important for reliable spatial measurements.

### 5. Reinforcement learning

The project includes a PPO-based safety-policy experiment. A model checkpoint has been referenced as `ppo_safety_cleanrl.pt`. The policy is intended to operate on a defined representation of the environment and evaluate safety-related actions.

A complete RL experiment should document its observation space, action space, reward function, environment dynamics, training configuration, and evaluation protocol.

### 6. Application layer

A React frontend and Python API backend provide the application layer for presenting processing outputs and safety-related analytics.

## Application context

The project has been developed around an industrial polishing-worker safety scenario, with a use case associated with Biorad Medisys Pvt. Ltd. Dataset references include video examples of safe and unsafe behaviours and PPE-related imagery.

## Evaluation methodology

| Component | Recommended evaluation metrics |
|---|---|
| Object detection | Precision, recall, mAP, per-class AP |
| Multi-object tracking | IDF1, HOTA or MOTA, identity switches |
| Segmentation | IoU, Dice score |
| Depth / 3D reconstruction | Depth error, geometric consistency |
| Safety-event analysis | Precision, recall, F1, false alarms |
| RL policy | Mean episodic return, constraint violations, success rate |
| Application | Processing latency, throughput, API reliability |

## Limitations

- Detection and tracking performance can be affected by occlusion, motion blur, lighting, camera movement, and domain shift.
- Monocular depth estimation may have scale ambiguity without calibration or an external depth reference.
- Point-cloud quality depends on depth accuracy, camera parameters, and coordinate alignment.
- Safety-event definitions require domain-specific validation.
- Reinforcement-learning performance depends on the training environment, reward design, and evaluation protocol.
- The system is intended for safety analysis and decision support, not as a replacement for certified safety systems or trained safety personnel.

## Future work

1. Establish a calibrated world-coordinate system.
2. Define a consistent spatial-state schema for workers, equipment, and safety zones.
3. Validate 3D reconstruction against reference measurements.
4. Build a labelled evaluation dataset for safety-related events.
5. Evaluate the PPO policy against rule-based and other baseline approaches.
6. Test robustness across camera positions, lighting conditions, and different work sequences.
7. Add reproducible experiments, versioned model artifacts, and automated tests.

## Contributor

**Om Narayan Pandit**, **Nimit Prakash**, **Vedant Shitole**, **Yash Parihar**

## Repository

https://github.com/Emperor2004/Spatial-AI-Digital-Twin
