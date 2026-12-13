// swift-tools-version: 6.0
import PackageDescription

// Built by scripts/build.sh, which says where Node's headers are and leaves Node's functions for load time.
let package = Package(
    name: "VibraKitNode",
    platforms: [.macOS(.v13)],
    products: [.library(name: "VibraKitNode", type: .dynamic, targets: ["VibraKitNode"])],
    dependencies: [.package(url: "https://github.com/Halqq/VibraKit", from: "1.0.0")],
    targets: [
        .target(name: "CNodeAPI"),
        .target(name: "VibraKitNode", dependencies: ["CNodeAPI", "VibraKit"]),
    ]
)
