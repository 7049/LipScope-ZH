# LipScope ZH · 视频字幕

导入视频，边看画面边核对字幕。点击任意一句即可跳到对应位置。原声由服务转写，静音段的视觉预测统一标为「唇语推测」。下载的 SRT 文件也保留这一标记。

本仓库公开浏览器前端和一个可下载的中文唇语校正层。**识别需要自备兼容的字幕服务和基础模型。** 单独打开 HTML 或把文件放进编程助手，无法直接完成视频识别。

## 校正权重

[下载 SafeTensors 权重（13.1 MiB）](https://github.com/7049/LipScope-ZH/raw/refs/heads/main/weights/lipscope-zh-ctc-delta-v0.3.0.safetensors) · [查看文件](weights/lipscope-zh-ctc-delta-v0.3.0.safetensors)

该文件仅含一组用于校正中文视觉语音识别输出的参数。它接收基础模型的编码特征，输出加到基础 CTC 分数上的增量。它不能直接读取视频，也不能替代基础模型。网页不会自动加载权重。

| 兼容项 | 规格 |
| --- | --- |
| 基础模型 | [CNVSRC 2025 VSR](https://github.com/liu12366262626/CNVSRC2025/blob/main/VSR/README_CN.md) 的 `model_avg_cncvs_2_3_cnvsrc.pth` |
| 张量 | `weight` 为 `[4470, 768]`，`bias` 为 `[4470]`，均为 float32 |
| 字表顺序 | 0 为空白符，1 至 4468 沿用对应基础模型的原始顺序，4469 为结束符 |
| 接入位置 | 对最后一维为 768 的特征 X，计算 `base_ctc(X) + X @ weight.T + bias`，再做概率归一化 |

下载后可核对 SHA-256。权重文件应为 13,749,872 字节。

~~~text
150b996f396127d989022ce96abf0a5ec1fa12f1f50a28e467fe1520236e551f
~~~

视觉预测可能误判相近口型、数字、姓名和否定词。看不清的片段可以留空。请逐句核验，不要把预测作为当事人的逐字引语。

## 使用前端

请只在可信的服务上导入有权处理的视频。浏览器会把视频发给当前站点的字幕服务。页面不会主动发布视频，也不会生成带字幕的视频文件。

将 `index.html`、`screen.css`、`mark.svg`、`app.js`、`cues.js` 放在站点根目录，并在同一来源提供下方接口。无需构建或第三方前端依赖。推荐使用浏览器能够直接播放的 H.264 编码 MP4 视频。服务端可以独立加载权重，站点的静态目录只需要这五个前端文件。

## 接口约定

向 `/api/subtitles` 发送 POST 请求，正文是视频的原始字节。请求使用 `Content-Type: application/octet-stream`、`X-LipScope: 1` 和 `X-Video-Format`，格式为 mp4、mov、m4v、webm 或 mkv。前端不会附带原文件名或本地路径。当前页面按整段视频处理，单次上限为 4 GiB、3 小时。

成功响应为 UTF-8 编码的 `application/x-ndjson`。每行一个对象，示例使用虚构短句。

~~~jsonl
{"event":"progress","percent":12}
{"event":"partial","cues":[{"start":300,"end":1700,"source":"voice","text":"欢迎回来"}]}
{"event":"done","duration":5000,"cues":[{"start":300,"end":1700,"source":"voice","text":"欢迎回来"},{"start":2400,"end":4100,"source":"lip","text":"明天见"}]}
~~~

- 时间以原视频开头为零点，单位为整数毫秒，区间含起点、不含终点。
- `voice` 表示原声转写，`lip` 表示唇形预测。文字由前端统一添加来源标记。
- `progress` 和 `partial` 可省略。中间字幕可分批返回，`done` 必须包含完整、有序且不重叠的字幕数组，允许空数组。
- 若无法处理，返回 HTTP 错误及 JSON 消息，或在流中以 `{"event":"error","message":"无法完成分析。"}` 结尾。不要向客户端发送内部调试信息。

## 开源致谢与模型来源

感谢以下项目的作者和维护者。

- **中文唇语** · 校正层与 [CNVSRC 2025 VSR](https://github.com/liu12366262626/CNVSRC2025/blob/main/VSR/README_CN.md) 配套，相关研究还包括 [CNVSRC 2024 Baseline](https://github.com/sectum1919/CNVSRC2024Baseline) 和 [Auto-AVSR](https://github.com/mpc001/auto_avsr)。
- **原声转写** · 评测时通过 [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) 调用 [Silero VAD](https://github.com/snakers4/silero-vad) 和 [SenseVoiceSmall](https://huggingface.co/FunAudioLLM/SenseVoiceSmall)。
- **处理与训练** · [FFmpeg](https://ffmpeg.org/) 解码音视频，[MediaPipe](https://github.com/google-ai-edge/mediapipe) 和 [OpenCV](https://github.com/opencv/opencv) 提取口部画面，[PyTorch](https://github.com/pytorch/pytorch) 用于训练校正层。公开权重采用 [SafeTensors](https://github.com/safetensors/safetensors) 格式。

[查看完整的第三方项目清单与许可说明](THIRD_PARTY_NOTICES.md)。上述工具和基础模型不随前端分发。

## 许可与范围

- 浏览器前端代码和界面资源使用 [Apache-2.0](LICENSE)，详见 [NOTICE](NOTICE)。
- `weights/` 下的校正权重单独提供，供非商业研究与比较评测使用。前端的 Apache-2.0 许可不覆盖该权重。本次发布不授予商用权利。
- 使用第三方基础模型和代码请核对其各自条款。CNVSRC 2025 对代码的适用范围见[上游说明](https://github.com/liu12366262626/CNVSRC2025/blob/main/VSR/README_CN.md#license)和[许可原文](https://github.com/liu12366262626/CNVSRC2025/blob/main/VSR/LICENSE)。

本仓库不提供第三方模型、视频素材、训练数据、训练程序、专用词库或推理服务。公开参数不代表任何个人授权使用其肖像、声音、姓名或其他个人信息。
