#!/bin/zsh
# Builds prebuilds/vibrakit.node, one file for Apple silicon and Intel, good for any Node or Electron (it only uses Node-API).
# Needs a Mac with the Xcode command line tools.
set -euo pipefail
cd "${0:A:h}/.."

HEADERS="$(node -p "require('node-api-headers').include_dir")"
SLICES=()
for ARCH in arm64 x86_64; do
    ARGUMENTS=(-c release --package-path native --triple "$ARCH-apple-macosx13.0" --product VibraKitNode
        -Xcc "-I$HEADERS" -Xlinker -undefined -Xlinker dynamic_lookup
        # Node only looks for this one name. Hiding the rest lets go of what is not used, SwiftUI included.
        -Xlinker -exported_symbol -Xlinker _napi_register_module_v1 -Xlinker -dead_strip -Xlinker -dead_strip_dylibs)
    swift build "${ARGUMENTS[@]}"
    SLICES+=("$(swift build "${ARGUMENTS[@]}" --show-bin-path)/libVibraKitNode.dylib")
done

mkdir -p prebuilds
lipo -create "${SLICES[@]}" -output prebuilds/vibrakit.node
strip -x prebuilds/vibrakit.node
# Apple silicon refuses code without a signature. Whoever ships an app signs it again with theirs.
codesign --force --sign - prebuilds/vibrakit.node
echo "prebuilds/vibrakit.node: $(lipo -archs prebuilds/vibrakit.node), $(du -h prebuilds/vibrakit.node | cut -f1 | tr -d ' ')"
