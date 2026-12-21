# Third-party licences — UpscaleNest

UpscaleNest's own site code (`index.html`, `assets/app.js`, `assets/i18n.js`, `assets/style.css`, `assets/site.js`, `tools/`, `tests/`) is released under the MIT License.

The tool runs on the following third-party components. All of them permit commercial use.

| Component | Version / revision | Licence | Copyright | Where it comes from |
|---|---|---|---|---|
| Real-ESRGAN `general-x4v3` model weights (`realesr-general-x4v3.pth`) | release v0.2.5.0 | BSD-3-Clause | © 2021 Xintao Wang | https://github.com/xinntao/Real-ESRGAN |
| ONNX export of the weights: `realesr-general-x4v3-fp16.onnx`, `realesr-general-x4v3-fp32.onnx` | HF revision `0e95d93e454cf6b5de9bdf5a1c9e7ec340d38231` | BSD-3-Clause (same weights) | Converted by Codeep (vlad-grig) | https://huggingface.co/vlad-grig/realesr-general-x4v3-onnx · hosted locally in `assets/models/` |
| ONNX Runtime Web (`onnxruntime-web`) | 1.31.1 (`ort.all.min.mjs` + WASM binaries) | MIT | © Microsoft Corporation | https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ |

## Pinned model files (SHA-256)

| File | Bytes | SHA-256 |
|---|---:|---|
| `assets/models/realesr-general-x4v3-fp16.onnx` (WebGPU, fp16 weights, fp32 I/O) | 2,444,980 | `19e86172c2f4345a40ac5b3467bcaa6702623d24f3defdf9feceb7a070f28288` |
| `assets/models/realesr-general-x4v3-fp32.onnx` (WebAssembly/CPU) | 4,866,420 | `7b10e80021ec3e0ff35017ae5022791879d93a799b2e201e1010a37510202266` |

Both files are verified against these hashes in the browser (SubtleCrypto) before the model is loaded. The upstream Real-ESRGAN weights file `realesr-general-x4v3.pth` has SHA-256 `8dc7edb9ac80ccdc30c3a5dca6616509367f05fbc184ad95b731f05bece96292` (per the model card).

---

## Real-ESRGAN — BSD 3-Clause License

```
BSD 3-Clause License

Copyright (c) 2021, Xintao Wang
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

A copy is also shipped at `assets/models/LICENSE-real-esrgan.txt`.

## ONNX Runtime — MIT License

```
MIT License

Copyright (c) Microsoft Corporation

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Model citation

```
@InProceedings{wang2021realesrgan,
  author    = {Xintao Wang and Liangbin Xie and Chao Dong and Yingshan Li},
  title     = {Real-ESRGAN: Training Real-World Blind Super-Resolution with Pure Synthetic Data},
  booktitle = {International Conference on Computer Vision Workshops (ICCVW)},
  date      = {2021}
}
```

## Notes

- The sample image (`assets/samples/upscale-sample.jpg`), the Open Graph image, the favicon and all test fixtures were drawn procedurally for this project (`tools/make_assets.py`) and contain no third-party imagery.
- No model with a non-commercial licence (such as those restricted to non-commercial research) is used.
- The planned Pro tier mentions the `Real-ESRGAN x4plus` model, which is also BSD-3-Clause; its licence and checksum will be added here when it ships.
