import ExpoModulesCore
import UIKit

enum AdjustButtonVariant: String {
  case accent
  case accentDim
}

public final class AdjustButtonView: ExpoView {
  public let onButtonPress = EventDispatcher()

  var systemImage: String = "plus"
  var title: String = ""
  var variant: AdjustButtonVariant = .accent
  var buttonWidth: CGFloat = 72 {
    didSet {
      invalidateIntrinsicContentSize()
    }
  }
  var buttonHeight: CGFloat = 72 {
    didSet {
      invalidateIntrinsicContentSize()
    }
  }
  var cornerRadius: CGFloat = 14
  var iconSize: CGFloat = 20
  var iconWeight: UIImage.SymbolWeight = .semibold
  var titleSize: CGFloat = 12
  var contentGap: CGFloat = 3
  var foregroundColor: UIColor?
  var disabledForegroundColor: UIColor?
  var accentColor: UIColor?
  var isDark: Bool = true
  var isButtonDisabled: Bool = false
  var hitSlop: CGFloat = 0
  var hapticOnPress: Bool = false
  var buttonAccessibilityLabel: String?
  var buttonAccessibilityHint: String?

  private let button = UIButton(type: .system)
  private let impactFeedback = UIImpactFeedbackGenerator(style: .light)

  // Fallback chrome for iOS 16.4–25 (and compatibility mode where Liquid Glass is unavailable).
  private let fallbackBlurView = UIVisualEffectView()
  private let fallbackTintView = UIView()
  private let fallbackBorderView = UIView()

  private var lastAppliedDisabled: Bool?
  private var lastAppliedVariant: AdjustButtonVariant?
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
    CGSize(width: buttonWidth, height: buttonHeight)
  }

  private func setupViews() {
    backgroundColor = .clear
    clipsToBounds = false
    isAccessibilityElement = false

    if !usesLiquidGlass {
      fallbackBlurView.isUserInteractionEnabled = false
      fallbackBlurView.clipsToBounds = true
      fallbackBlurView.layer.cornerCurve = .continuous
      addSubview(fallbackBlurView)

      fallbackTintView.isUserInteractionEnabled = false
      fallbackTintView.clipsToBounds = true
      fallbackTintView.layer.cornerCurve = .continuous
      addSubview(fallbackTintView)

      fallbackBorderView.isUserInteractionEnabled = false
      fallbackBorderView.backgroundColor = .clear
      fallbackBorderView.layer.cornerCurve = .continuous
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
      button.addTarget(
        self,
        action: #selector(handleHighlightReset),
        for: [.touchUpInside, .touchUpOutside, .touchCancel, .touchDragExit]
      )
    }
    addSubview(button)
  }

  private func registerTraitObserver() {
    if #available(iOS 17.0, *) {
      registerForTraitChanges(
        [
          UITraitAccessibilityContrast.self,
          UITraitDisplayScale.self,
          UITraitPreferredContentSizeCategory.self,
        ]
      ) { (view: AdjustButtonView, _) in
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
      let radius = min(cornerRadius, min(rect.width, rect.height) / 2)
      fallbackBlurView.frame = rect
      fallbackBlurView.layer.cornerRadius = radius
      fallbackTintView.frame = rect
      fallbackTintView.layer.cornerRadius = radius
      fallbackBorderView.frame = rect
      fallbackBorderView.layer.cornerRadius = radius
      fallbackBorderView.layer.borderWidth = GlassButtonSupport.fallbackBorderWidth(for: traitCollection)
    }
  }

  public override func point(inside point: CGPoint, with event: UIEvent?) -> Bool {
    guard !isHidden, alpha >= 0.01, !isButtonDisabled else {
      return false
    }
    return bounds.insetBy(dx: -hitSlop, dy: -hitSlop).contains(point)
  }

  public override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
    guard !isHidden, alpha >= 0.01, !isButtonDisabled else {
      return nil
    }
    return bounds.insetBy(dx: -hitSlop, dy: -hitSlop).contains(point) ? button : nil
  }

  func applyPropsUpdate() {
    let shouldAnimate =
      hasCompletedInitialApply &&
      window != nil &&
      !UIAccessibility.isReduceMotionEnabled &&
      (lastAppliedDisabled != isButtonDisabled || lastAppliedVariant != variant)

    overrideUserInterfaceStyle = isDark ? .dark : .light
    button.overrideUserInterfaceStyle = isDark ? .dark : .light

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

  private func symbolImageValue(tint: UIColor?) -> UIImage? {
    let scaled = GlassButtonSupport.scaledMetric(iconSize, textStyle: .title3, traitCollection: traitCollection)
    let symbolConfig = UIImage.SymbolConfiguration(pointSize: scaled, weight: iconWeight)
    guard let image = UIImage(systemName: systemImage, withConfiguration: symbolConfig) else {
      return nil
    }
    if let tint {
      return image.withTintColor(tint, renderingMode: .alwaysOriginal)
    }
    return image.withRenderingMode(.alwaysTemplate)
  }

  private func attributedTitleValue() -> AttributedString? {
    guard !title.isEmpty else { return nil }
    let scaled = GlassButtonSupport.scaledMetric(titleSize, textStyle: .caption1, traitCollection: traitCollection)
    let font = UIFont.monospacedDigitSystemFont(ofSize: scaled, weight: .semibold)
    var attributes = AttributeContainer()
    attributes.font = font
    return AttributedString(title, attributes: attributes)
  }

  private func resolvedForegroundColor() -> UIColor {
    if isButtonDisabled {
      // Avoid double-dimming when UIKit renders the native disabled glass state.
      return usesLiquidGlass ? UIColor.label : (disabledForegroundColor ?? UIColor.tertiaryLabel)
    }
    if variant == .accent {
      return foregroundColor ?? UIColor.white
    }
    return foregroundColor ?? accentColor ?? UIColor.systemBlue
  }

  private func applyCommonConfiguration(_ config: inout UIButton.Configuration) {
    let foreground = resolvedForegroundColor()
    let imageTint: UIColor? = (usesLiquidGlass && isButtonDisabled) ? nil : foreground
    config.cornerStyle = .fixed
    config.background.cornerRadius = cornerRadius
    config.contentInsets = NSDirectionalEdgeInsets(top: 0, leading: 4, bottom: 0, trailing: 4)
    config.image = symbolImageValue(tint: imageTint)
    config.imagePlacement = .top
    config.imagePadding = contentGap
    config.attributedTitle = attributedTitleValue()
    config.titleAlignment = .center
    config.titleLineBreakMode = .byTruncatingTail
    config.baseForegroundColor = foreground
  }

  private func configureTitleLabelScaling() {
    button.titleLabel?.numberOfLines = 1
    button.titleLabel?.adjustsFontSizeToFitWidth = true
    button.titleLabel?.minimumScaleFactor = 0.7
  }

  private func applyLiquidGlassAppearance(animated: Bool) {
    #if compiler(>=6.2)
    if #available(iOS 26.0, *) {
      let tint = accentColor ?? .systemBlue
      let isEnabledAccent = variant == .accent && !isButtonDisabled

      var config: UIButton.Configuration = isEnabledAccent ? .prominentGlass() : .glass()
      applyCommonConfiguration(&config)
      if isEnabledAccent {
        config.baseBackgroundColor = tint
      } else if !isButtonDisabled {
        let glassEffect = UIGlassEffect(style: .regular)
        glassEffect.isInteractive = true
        glassEffect.tintColor = tint.withAlphaComponent(isDark ? 0.18 : 0.12)
        config.background.visualEffect = glassEffect
      } else {
        config.baseBackgroundColor = nil
      }

      let foreground = resolvedForegroundColor()
      let apply = {
        self.button.tintColor = foreground
        self.button.configuration = config
        self.configureTitleLabelScaling()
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
    let tint = accentColor ?? .systemBlue

    let blurStyle: UIBlurEffect.Style = isDark ? .systemUltraThinMaterialDark : .systemUltraThinMaterialLight
    fallbackBlurView.effect = reduceTransparency ? nil : UIBlurEffect(style: blurStyle)
    fallbackBlurView.backgroundColor = reduceTransparency ? .secondarySystemBackground : .clear

    let isEnabledAccent = variant == .accent && !isButtonDisabled
    let isDisabled = isButtonDisabled
    let glassFillColor: UIColor = reduceTransparency ? .tertiarySystemBackground : .quaternarySystemFill
    let accentDimFillColor = tint.withAlphaComponent(isDark ? 0.18 : 0.12)
    let targetFill: UIColor = isEnabledAccent ? tint : (isDisabled ? glassFillColor : accentDimFillColor)
    let borderColor: UIColor = increaseContrast
      ? UIColor.label.withAlphaComponent(0.45)
      : UIColor.separator

    var config = UIButton.Configuration.plain()
    applyCommonConfiguration(&config)
    config.baseBackgroundColor = .clear

    let apply = {
      self.fallbackTintView.backgroundColor = targetFill
      self.fallbackBlurView.alpha = isEnabledAccent ? 0.0 : 1.0
      self.fallbackBorderView.layer.borderColor = borderColor.resolvedColor(with: self.traitCollection).cgColor
      self.fallbackBorderView.layer.borderWidth = GlassButtonSupport.fallbackBorderWidth(for: self.traitCollection)
      self.fallbackBorderView.alpha = isEnabledAccent ? 0.0 : 1.0

      self.button.configuration = config
      self.configureTitleLabelScaling()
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
    if hapticOnPress && !isButtonDisabled {
      impactFeedback.prepare()
    }
  }

  @objc private func handleTouchUpInside() {
    guard !isButtonDisabled else { return }
    if hapticOnPress {
      impactFeedback.impactOccurred()
    }
    onButtonPress()
  }

  @objc private func handleHighlightChange() {
    guard !isButtonDisabled else { return }
    let duration: TimeInterval = UIAccessibility.isReduceMotionEnabled ? 0 : 0.08
    UIView.animate(withDuration: duration, delay: 0, options: [.beginFromCurrentState, .allowUserInteraction]) {
      self.alpha = 0.6
    }
  }

  @objc private func handleHighlightReset() {
    let duration: TimeInterval = UIAccessibility.isReduceMotionEnabled ? 0 : 0.14
    UIView.animate(withDuration: duration, delay: 0, options: [.beginFromCurrentState, .allowUserInteraction]) {
      self.alpha = 1.0
    }
  }
}
