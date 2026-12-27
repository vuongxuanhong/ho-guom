#!/bin/bash
# usage: ./shot.sh view1 view2@0.88 ...
cd "$(dirname "$0")"
export __NV_PRIME_RENDER_OFFLOAD=1 __GLX_VENDOR_LIBRARY_NAME=nvidia __EGL_VENDOR_LIBRARY_FILENAMES=/usr/share/glvnd/egl_vendor.d/10_nvidia.json
timeout 300 node shot.mjs "$@"
