# 第三方项目致谢与模型来源

[LipScope ZH](README.md) 公开了浏览器前端和中文唇语校正层。以下按用途列出基础模型、研究来源、文件格式和开发评测工具。单独部署网页无需安装这些工具。

## 校正权重与视觉语音识别

本仓库发布的 [CTC 校正层](weights/lipscope-zh-ctc-delta-v0.3.0.safetensors) 只含 `weight` 和 `bias` 两个张量。接入时需要与 CNVSRC 2025 VSR 的编码特征和字表顺序匹配，详见[接入规格](README.md#校正权重)。

| 项目 | 与 LipScope ZH 的关系 | 上游许可 |
| --- | --- | --- |
| [CNVSRC 2025 VSR](https://github.com/liu12366262626/CNVSRC2025/blob/main/VSR/README_CN.md) | 当前校正层对应的中文唇语基线。对应的模型文件为 `model_avg_cncvs_2_3_cnvsrc.pth`。 | [代码使用范围](https://github.com/liu12366262626/CNVSRC2025/blob/main/VSR/README_CN.md#license) · [许可原文](https://github.com/liu12366262626/CNVSRC2025/blob/main/VSR/LICENSE) |
| [CNVSRC 2024 Baseline](https://github.com/sectum1919/CNVSRC2024Baseline/blob/master/README_CN.md) | 早期推理实现参考了这一版的结构，评测时也用它做对照。 | [代码使用范围](https://github.com/sectum1919/CNVSRC2024Baseline/blob/master/README_CN.md#license) · [许可原文](https://github.com/sectum1919/CNVSRC2024Baseline/blob/master/LICENSE) |
| [Auto-AVSR](https://github.com/mpc001/auto_avsr) | 上述两代 CNVSRC 基线注明的代码来源。参见 [Pingchuan Ma 等人的论文与引用信息](https://github.com/mpc001/auto_avsr#citation)。 | [代码 Apache-2.0](https://github.com/mpc001/auto_avsr/blob/main/LICENSE) · [预训练模型说明](https://github.com/mpc001/auto_avsr#license) |
| [SafeTensors](https://github.com/safetensors/safetensors#format) | 校正参数采用的文件格式。前端不加载该文件。 | [参考实现 Apache-2.0](https://github.com/safetensors/safetensors/blob/main/LICENSE) |

CNVSRC 2024 和 2025 的上游说明均将代码用途限定为非商业的比较研究或基准评测。基础模型、字表及相关数据的使用条件请按各自发布方的说明核对。

## 原声转写

评测时先检测人声，再转写有声片段。浏览器通过[字幕接口](README.md#接口约定)接收结果，兼容服务可以采用其他实现。

| 项目 | 用途 | 上游许可 |
| --- | --- | --- |
| [Silero VAD](https://github.com/snakers4/silero-vad) | 检测语音活动，使用 [k2-fsa 导出的 silero_vad.onnx](https://k2-fsa.github.io/sherpa/onnx/vad/silero-vad.html)。 | [MIT](https://github.com/snakers4/silero-vad/blob/master/LICENSE) |
| [SenseVoiceSmall](https://huggingface.co/FunAudioLLM/SenseVoiceSmall) | 阿里巴巴集团 FunAudioLLM / FunASR 团队的语音识别模型。评测使用 [sherpa-onnx 转换的 2024-07-17 INT8 版](https://k2-fsa.github.io/sherpa/onnx/sense-voice/pretrained.html)。 | [SenseVoice 代码 MIT](https://github.com/QwenAudio/SenseVoice/blob/main/LICENSE) · [FunASR 模型协议 v1.1 与 SenseVoiceSmall 说明](https://github.com/QwenAudio/SenseVoice/blob/main/MODEL_LICENSE.md) |
| [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) | 调用语音活动检测和语音识别模型。 | [Apache-2.0](https://github.com/k2-fsa/sherpa-onnx/blob/v2.0.4/LICENSE) |
| [ONNX Runtime](https://github.com/microsoft/onnxruntime) | 为 sherpa-onnx 提供 ONNX 模型推理支持。 | [MIT](https://github.com/microsoft/onnxruntime/blob/main/LICENSE) |

## 音视频处理与评测工具

| 项目 | 用途 | 上游许可 |
| --- | --- | --- |
| [FFmpeg](https://ffmpeg.org/) | 解码视频帧和音轨。 | [LGPL 或 GPL 等，取决于构建选项](https://ffmpeg.org/legal.html) |
| [imageio-ffmpeg](https://github.com/imageio/imageio-ffmpeg) | 在 Python 环境中定位 FFmpeg 可执行文件。 | [Python 封装 BSD-2-Clause](https://github.com/imageio/imageio-ffmpeg/blob/main/LICENSE) |
| [MediaPipe](https://github.com/google-ai-edge/mediapipe) | 通过 Face Detection 和 Face Mesh 定位人脸及嘴唇关键点。 | [代码 Apache-2.0](https://github.com/google-ai-edge/mediapipe/blob/v0.10.21/LICENSE) |
| [OpenCV](https://github.com/opencv/opencv) · [opencv-contrib-python](https://github.com/opencv/opencv-python) | 灰度转换、口部对齐、裁切与缩放。 | [OpenCV 4.11 Apache-2.0](https://github.com/opencv/opencv/blob/4.11.0/LICENSE) · [打包脚本 MIT](https://github.com/opencv/opencv-python/blob/4.x/LICENSE.txt) · [随包组件](https://github.com/opencv/opencv-python/blob/4.x/LICENSE-3RD-PARTY.txt) |
| [NumPy](https://github.com/numpy/numpy) | 处理图像、音频采样和数值数组。 | [BSD-3-Clause](https://github.com/numpy/numpy/blob/v1.26.4/LICENSE.txt) |
| [PyTorch](https://github.com/pytorch/pytorch) | 视觉模型推理、张量运算与 CTC 校正层训练。 | [BSD-3-Clause](https://github.com/pytorch/pytorch/blob/main/LICENSE) |
| [pypinyin](https://github.com/mozillazg/python-pinyin) | 对照汉字读音、统计音节错误并复核同音字。 | [MIT](https://github.com/mozillazg/python-pinyin/blob/master/LICENSE.txt) |
| [CPython](https://github.com/python/cpython) | 开发和评测脚本的 Python 运行环境。 | [Python 许可及随附声明](https://github.com/python/cpython/blob/3.12/LICENSE) |

## 前端与分发范围

[网页](index.html)使用浏览器原生视频和字幕接口。样式表中的 [Inter](https://github.com/rsms/inter/blob/master/LICENSE.txt) 与 [Liberation Mono](https://github.com/liberationfonts/liberation-fonts/blob/main/LICENSE) 是本机候选字体，两者均采用 SIL OFL 1.1。网页只调用设备已有的字体，仓库不附带字体文件。

前端代码和界面资源采用 [Apache-2.0](LICENSE)。[校正权重的使用范围](README.md#许可与范围)单独规定，仅供非商业研究与比较评测。仓库未附带上述第三方模型、服务端实现或训练数据。各项目的许可仅适用于相应的代码、模型或资源，详见上游原文及本仓库的 [NOTICE](NOTICE)。
