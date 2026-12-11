// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "ShoppingWallet",
    platforms: [.iOS(.v16), .macOS(.v13)],
    products: [.library(name: "ShoppingWallet", targets: ["ShoppingWallet"])],
    targets: [
        .target(name: "ShoppingWallet"),
        .testTarget(name: "ShoppingWalletTests", dependencies: ["ShoppingWallet"])
    ]
)
