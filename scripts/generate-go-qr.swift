// Author QR artwork for the store tiles with macOS CoreImage (authoring-only; not needed in CI).
// Run from the repository root after changing content/go/pages.json, GO_APPS or store links in apps.json:  swift scripts/generate-go-qr.swift
import CoreImage
import CryptoKit
import Foundation

let data = try JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: "content/go/pages.json"))) as! [String: Any]
var urls: [String] = []
for (_, page) in data["pages"] as! [String: Any] {
    for app in (page as! [String: Any])["apps"] as? [[Any]] ?? [] { urls.append("https://apps.apple.com/app/id\(app[1] as! String)") }
}
for (id, package) in [("6832132208", "com.whitesheep0601.kanji"), ("6833926694", "com.whitesheep0601.jgrammar")] {
    urls.append("https://apps.apple.com/app/id\(id)")
    urls.append("https://play.google.com/store/apps/details?id=\(package)")
}
let registry = try ["apps.json", "content/app-help.json"].flatMap { try JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: $0))) as! [[String: Any]] }
for app in registry {
    if let listing = app["app_store_url"] as? String, let number = listing.components(separatedBy: "/id").last { urls.append("https://apps.apple.com/app/id\(number)") }
    if let listing = app["play_store_url"] as? String { urls.append(listing) }
}
try FileManager.default.createDirectory(atPath: "assets/go", withIntermediateDirectories: true)
let context = CIContext()
for url in Set(urls).sorted() {
    let filter = CIFilter(name: "CIQRCodeGenerator")!
    filter.setValue(Data(url.utf8), forKey: "inputMessage")
    filter.setValue("M", forKey: "inputCorrectionLevel")
    let output = filter.outputImage!
    let size = Int(output.extent.width)
    var pixels = [UInt8](repeating: 0, count: size * size * 4)
    context.render(output, toBitmap: &pixels, rowBytes: size * 4, bounds: output.extent, format: .RGBA8, colorSpace: CGColorSpaceCreateDeviceRGB())
    var path = ""
    for y in 0..<size { for x in 0..<size where pixels[(y * size + x) * 4] < 128 { path += "M\(x + 3) \(y + 3)h1v1h-1z" } }
    let box = size + 6
    let svg = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 \(box) \(box)\" shape-rendering=\"crispEdges\"><path fill=\"#fff\" d=\"M0 0h\(box)v\(box)H0z\"/><path fill=\"#000\" d=\"\(path)\"/></svg>\n"
    let name = SHA256.hash(data: Data(url.utf8)).map { String(format: "%02x", $0) }.joined().prefix(16)
    // Read the artwork back before keeping it, so a wrong code never ships.
    let big = output.transformed(by: CGAffineTransform(scaleX: 8, y: 8)).composited(over: CIImage(color: .white).cropped(to: CGRect(x: -32, y: -32, width: size * 8 + 64, height: size * 8 + 64)))
    let found = CIDetector(ofType: CIDetectorTypeQRCode, context: context, options: nil)!.features(in: big).compactMap { ($0 as? CIQRCodeFeature)?.messageString }
    precondition(found == [url], "QR check failed for \(url): \(found)")
    try svg.write(toFile: "assets/go/\(name).svg", atomically: true, encoding: .utf8)
}
print("\(Set(urls).count) QR codes")
