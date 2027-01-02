import ExpoModulesCore
import UIKit

enum CircularMenuButtonVariant: String {
  case glass
  case accent
}

public final class CircularMenuButtonView: ExpoView {
  public let onButtonPress = EventDispatcher()
  public let onButtonLongPress = EventDispatcher()

  var systemImage: String = "circle"
  var variant: CircularMenuButtonVariant = .glass
  var buttonSize: CGFloat = 44 {
    didSet {
      invalidateIntrinsicContentSize()
    }
  }
  var iconSize: CGFloat = 17
  var iconWeight: UIImage.SymbolWeight = .medium
  var iconColor: UIColor?
  var disabledIconColor: UIColor?
  var accentColor: UIColor?
  var isDark: Bool = true
  var isButtonDisabled: Bool = false
  var hitSlop: CGFloat = 0
  var longPressEnabled: Bool = false
  var longPressDelayMs: Double = 600
  var hapticOnPress: Bool = false
  var buttonAccessibilityLabel: String?
  var buttonAccessibilityHint: String?

  private let button = UIButton(type: .system)
  private let selectionFeedback = UISelectionFeedbackGenerator()
  private var longPressRecognizer: UILongPressGestureRecognizer?
  private var didFireLongPress = false

  // Fallback chrome for iOS 16.4–25 (and compatibility mode where Liquid Glass is unavailable).
  private let fallbackBlurView = UIVisualEffectView()
  private let fallbackHighlightView = UIView()
  private let fallbackAccentView = UIView()
  private let fallbackBorderView = UIView()

  private var lastAppliedDisabled: Bool?
  private var lastAppliedVariant: CircularMenuButtonVariant?
  private var hasCompletedInitialApply = false

  private let usesLiquidGlass: Bool = GlassButtonSupport.isLiquidGlassAvailable()

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    setupViews()
    registerAccessibilityObservers()
    registerTraitObserver()
  }

  deinit {
    NotificationCenter.default.removeObserver(self)
  }

  public override var intrinsicContentSize: CGSize {
    CGSize(width: buttonSize, height: buttonSize)
  }

  private func setupViews() {
    backgroundColor = .clear
    clipsToBounds = false
    isAccessibilityElement = false

    if !usesLiquidGlass {
      fallbackBlurView.isUserInteractionEnabled = false
      fallbackBlurView.clipsToBounds = true
      addSubview(fallbackBlurView)

      fallbackHighlightView.isUserInteractionEnabled = false
      fallbackBlurView.contentView.addSubview(fallbackHighlightView)

      fallbackAccentView.isUserInteractionEnabled = false
      fallbackAccentView.clipsToBounds = true
      addSubview(fallbackAccentView)

      fallbackBorderView.isUserInteractionEnabled = false
      fallbackBorderView.backgroundColor = .clear
      fallbackBorderView.layer.borderWidth = GlassButtonSupport.fallbackBorderWidth(for: traitCollection)
      addSubview(fallbackBorderView)
    }

    button.clipsToBounds = false
    button.isAccessibilityElement = true
    button.accessibilityTraits = [.button]
    button.addTarget(self, action: #selector(handleTouchDown), for: .touchDown)
    button.addTarget(self, action: #selector(handleTouchUpInside), for: .touchUpInside)
    if !usesLiquidGlass {
      button.addTarget(self, action: #selector(handleHighlightChange), for: [.touchDown, .touchDragEnter])
      button.addTarget(self, action: #selector(handleHighlightReset), for: [.touchUpInside, .touchUpOutside, .touchCancel, .touchDragExit])
    }
    addSubview(button)

    let recognizer = UILongPressGestureRecognizer(target: self, action: #selector(handleLongPress(_:)))
    recognizer.minimumPressDuration = 0.6
    recognizer.cancelsTouchesInView = true
    recognizer.isEnabled = false
    button.addGestureRecognizer(recognizer)
    longPressRecognizer = recognizer
  }

  private func registerTraitObserver() {
    if #available(iOS 17.0, *) {
      registerForTraitChanges(
        [
          UITraitAccessibilityContrast.self,
          UITraitDisplayScale.self,
          UITraitPreferredContentSizeCategory.self,
        ]
      ) { (view: CircularMenuButtonView, _) in
        guard view.hasCompletedInitialApply else { return }
        if !view.usesLiquidGlass {
          view.fallbackBorderView.layer.borderWidth = GlassButtonSupport.fallbackBorderWidth(for: view.traitCollection)
        }
        view.applyAppearance(animated: false)
      }
    }
  }

  private func registerAccessibilityObservers() {
    let center = NotificationCenter.default
    if #unavailable(iOS 17.0) {
      center.addObserver(
        self,
        selector: #selector(handleEnvironmentDidChange),
        name: UIContentSizeCategory.didChangeNotification,
        object: nil
      )
    }
    if !usesLiquidGlass {
      center.addObserver(
        self,
        selector: #selector(handleEnvironmentDidChange),
        name: UIAccessibility.reduceTransparencyStatusDidChangeNotification,
        object: nil
      )
      center.addObserver(
        self,
        selector: #selector(handleEnvironmentDidChange),
        name: UIAccessibility.darkerSystemColorsStatusDidChangeNotification,
        object: nil
      )
    }
  }

  @objc private func handleEnvironmentDidChange() {
    guard hasCompletedInitialApply else { return }
    applyAppearance(animated: false)
  }

  public override func layoutSubviews() {
    super.layoutSubviews()
    let rect = bounds
    button.frame = rect

    if !usesLiquidGlass {
      let radius = min(rect.width, rect.height) / 2
      fallbackBlurView.frame = rect
      fallbackBlurView.layer.cornerRadius = radius
      fallbackHighlightView.frame = fallbackBlurView.bounds
      fallbackAccentView.frame = rect
      fallbackAccentView.layer.cornerRadius = radius
      fallbackBorderView.frame = rect
      fallbackBorderView.layer.cornerRadius = radius
      fallbackBorderView.layer.borderWidth = GlassButtonSupport.fallbackBorderWidth(for: traitCollection)
    }
  }

  public override func point(inside point: CGPoint, with event: UIEvent?) -> Bool {
    guard isUserInteractionEnabled, !isHidden, alpha >= 0.01, !isButtonDisabled else {
      return false
    }
    let expanded = bounds.insetBy(dx: -hitSlop, dy: -hitSlop)
    return expanded.contains(point)
  }

  public override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
    guard isUserInteractionEnabled, !isHidden, alpha >= 0.01, !isButtonDisabled else {
      return nil
    }
    let expanded = bounds.insetBy(dx: -hitSlop, dy: -hitSlop)
    return expanded.contains(point) ? button : nil
  }

  func applyPropsUpdate() {
    let shouldAnimate =
      hasCompletedInitialApply &&
      window != nil &&
      !UIAccessibility.isReduceMotionEnabled &&
      (lastAppliedDisabled != isButtonDisabled || lastAppliedVariant != variant)

    overrideUserInterfaceStyle = isDark ? .dark : .light
    button.overrideUserInterfaceStyle = isDark ? .dark : .light

    longPressRecognizer?.minimumPressDuration = max(0.1, longPressDelayMs / 1000.0)
    longPressRecognizer?.isEnabled = longPressEnabled && !isButtonDisabled

    button.isEnabled = !isButtonDisabled
    button.isUserInteractionEnabled = !isButtonDisabled
    button.accessibilityLabel = buttonAccessibilityLabel
    button.accessibilityHint = buttonAccessibilityHint
    button.accessibilityTraits = isButtonDisabled ? [.button, .notEnabled] : [.button]

    applyAppearance(animated: shouldAnimate)

    lastAppliedDisabled = isButtonDisabled
    lastAppliedVariant = variant
    hasCompletedInitialApply = true
  }

  private func applyAppearance(animated: Bool) {
    if usesLiquidGlass {
      applyLiquidGlassAppearance(animated: animated)
    } else {
      applyFallbackAppearance(animated: animated)
    }
  }

  private func resolvedIconColor() -> UIColor {
    if variant == .accent && isButtonDisabled {
      // Avoid double-dimming when UIKit renders the native .disabled glass state.
      return usesLiquidGlass ? UIColor.label : (disabledIconColor ?? UIColor.tertiaryLabel)
    }
    return iconColor ?? UIColor.label
  }

  private func scaledIconSize() -> CGFloat {
    GlassButtonSupport.scaledMetric(iconSize, textStyle: .body, traitCollection: traitCollection)
  }

  private func symbolImageViewValue(tint: UIColor?) -> UIImage? {
    let symbolConfig = UIImage.SymbolConfiguration(pointSize: scaledIconSize(), weight: iconWeight)
    guard let image = UIImage(systemName: systemImage, withConfiguration: symbolConfig) else {
      return nil
    }
    if let tint {
      return image.withTintColor(tint, renderingMode: .alwaysOriginal)
    }
    return image.withRenderingMode(.alwaysTemplate)
  }

  private func applyLiquidGlassAppearance(animated: Bool) {
    #if compiler(>=6.2)
    if #available(iOS 26.0, *) {
      let tint = accentColor ?? .systemBlue
      let foreground = resolvedIconColor()
      let isEnabledAccent = variant == .accent && !isButtonDisabled

      var config: UIButton.Configuration = isEnabledAccent ? .prominentGlass() : .glass()
      config.cornerStyle = .capsule
      config.contentInsets = .zero
      config.image = symbolImageViewValue(tint: isButtonDisabled ? nil : foreground)
      config.baseForegroundColor = foreground
      config.baseBackgroundColor = isEnabledAccent ? tint : nil

      // Let UIKit dim the symbol inside an intact Liquid Glass capsule on disabled state.
      let apply = {
        self.button.tintColor = foreground
        self.button.configuration = config
        self.button.alpha = 1.0
      }

      if animated {
        UIView.transition(
          with: button,
          duration: 0.2,
          options: [.transitionCrossDissolve, .allowUserInteraction, .beginFromCurrentState],
          animations: apply
        )
      } else {
        apply()
      }
      return
    }
    #endif
  }

  private func applyFallbackAppearance(animated: Bool) {
    let reduceTransparency = UIAccessibility.isReduceTransparencyEnabled
    let increaseContrast = UIAccessibility.isDarkerSystemColorsEnabled

    let blurStyle: UIBlurEffect.Style = isDark ? .systemUltraThinMaterialDark : .systemUltraThinMaterialLight
    fallbackBlurView.effect = reduceTransparency ? nil : UIBlurEffect(style: blurStyle)
    fallbackBlurView.backgroundColor = reduceTransparency ? .secondarySystemBackground : .clear

    let highlightColor: UIColor = reduceTransparency
      ? .secondarySystemFill
      : .tertiarySystemFill
    let glassBgColor: UIColor = reduceTransparency
      ? .tertiarySystemBackground
      : .quaternarySystemFill
    let borderColor: UIColor = increaseContrast
      ? UIColor.label.withAlphaComponent(0.45)
      : UIColor.separator

    let isEnabledAccent = variant == .accent && !isButtonDisabled
    let isDisabledAccent = variant == .accent && isButtonDisabled
    let targetTint = resolvedIconColor()

    let apply = {
      self.fallbackHighlightView.backgroundColor = isDisabledAccent ? glassBgColor : highlightColor
      self.fallbackAccentView.backgroundColor = self.accentColor ?? .systemBlue
      self.fallbackAccentView.alpha = isEnabledAccent ? 1.0 : 0.0
      self.fallbackBlurView.alpha = isEnabledAccent ? 0.0 : (self.variant == .glass && self.isButtonDisabled ? 0.5 : 1.0)
      self.fallbackBorderView.layer.borderColor = borderColor.resolvedColor(with: self.traitCollection).cgColor
      self.fallbackBorderView.layer.borderWidth = GlassButtonSupport.fallbackBorderWidth(for: self.traitCollection)
      self.fallbackBorderView.alpha = isEnabledAccent ? 0.0 : (self.variant == .glass && self.isButtonDisabled ? 0.5 : 1.0)

      self.button.setImage(self.symbolImageViewValue(tint: nil), for: .normal)
      self.button.tintColor = targetTint
      // UIButton already dims its template image when disabled; avoid double-dimming.
      self.button.alpha = 1.0
    }

    if animated {
      UIView.animate(
        withDuration: 0.2,
        delay: 0,
        options: [.beginFromCurrentState, .curveEaseInOut],
        animations: apply
      )
    } else {
      apply()
    }
  }

  @objc private func handleTouchDown() {
    didFireLongPress = false
    if hapticOnPress && !isButtonDisabled {
      selectionFeedback.prepare()
    }
  }

  @objc private func handleTouchUpInside() {
    guard !isButtonDisabled, !didFireLongPress else {
      didFireLongPress = false
      return
    }
    if hapticOnPress {
      selectionFeedback.selectionChanged()
    }
    onButtonPress()
  }

  @objc private func handleLongPress(_ recognizer: UILongPressGestureRecognizer) {
    switch recognizer.state {
    case .began:
      guard !isButtonDisabled else { return }
      didFireLongPress = true
      button.cancelTracking(with: nil)
      if !usesLiquidGlass {
        handleHighlightReset()
      }
      onButtonLongPress()
    case .ended, .cancelled, .failed:
      // Reset here so a future VoiceOver activation without touchDown isn't swallowed.
      didFireLongPress = false
    default:
      break
    }
  }

  @objc private func handleHighlightChange() {
    guard !isButtonDisabled else { return }
    let duration: TimeInterval = UIAccessibility.isReduceMotionEnabled ? 0 : 0.08
    UIView.animate(withDuration: duration, delay: 0, options: [.beginFromCurrentState, .allowUserInteraction]) {
      self.alpha = 0.7
    }
  }

  @objc private func handleHighlightReset() {
    let duration: TimeInterval = UIAccessibility.isReduceMotionEnabled ? 0 : 0.14
    UIView.animate(withDuration: duration, delay: 0, options: [.beginFromCurrentState, .allowUserInteraction]) {
      self.alpha = 1.0
    }
  }
}
