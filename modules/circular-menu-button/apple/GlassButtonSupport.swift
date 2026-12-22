import UIKit

enum GlassButtonSupport {
  static func isLiquidGlassAvailable() -> Bool {
    #if compiler(>=6.2)
    if #available(iOS 26.0, *) {
      guard let glassEffectClass = NSClassFromString("UIGlassEffect") as? NSObject.Type,
        glassEffectClass.responds(to: Selector(("effectWithStyle:"))) else {
        return false
      }
      if #available(iOS 27.0, *), buildSDKMajorVersion() >= 27 {
        return true
      }
      if let requiresCompatibility = Bundle.main.infoDictionary?["UIDesignRequiresCompatibility"] as? Bool {
        return !requiresCompatibility
      }
      return true
    }
    #endif
    return false
  }

  private static func buildSDKMajorVersion() -> Int {
    guard let platformVersion = Bundle.main.infoDictionary?["DTPlatformVersion"] as? String,
      let major = Int(platformVersion.prefix { $0.isNumber }) else {
      return 0
    }
    return major
  }

  static func symbolWeight(from raw: String) -> UIImage.SymbolWeight {
    switch raw {
    case "regular":
      return .regular
    case "semibold":
      return .semibold
    case "bold":
      return .bold
    default:
      return .medium
    }
  }

  static func fallbackBorderWidth(for traitCollection: UITraitCollection) -> CGFloat {
    let hairline = 1.0 / max(1.0, traitCollection.displayScale)
    return UIAccessibility.isDarkerSystemColorsEnabled ? max(1.0, hairline * 2) : hairline
  }

  static func scaledMetric(
    _ baseSize: CGFloat,
    textStyle: UIFont.TextStyle,
    traitCollection: UITraitCollection,
    maxMultiplier: CGFloat = 1.35
  ) -> CGFloat {
    let scaled = UIFontMetrics(forTextStyle: textStyle).scaledValue(
      for: baseSize,
      compatibleWith: traitCollection
    )
    return min(scaled, baseSize * maxMultiplier)
  }
}
