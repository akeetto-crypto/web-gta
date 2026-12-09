#!/usr/bin/env python3
# Run: python3 scripts/restore-engine-wasm-workflow.py
# Then: mv engine-wasm-experiment.yml .github/workflows/ && git add/commit/push
import base64, zlib, pathlib
print('Loading embedded workflow...')
b64 = open(__file__).read().split('B64_START\n',1)[1].split('\nB64_END',1)[0].replace('\n','')
data = zlib.decompress(base64.b64decode(b64))
pathlib.Path('engine-wasm-experiment.yml').write_bytes(data)
print('Wrote engine-wasm-experiment.yml', len(data), 'bytes')
print('Next: cp engine-wasm-experiment.yml .github/workflows/ && git add .github/workflows/engine-wasm-experiment.yml && git commit -m "Restore workflow from b78d9fb" && git push')
