import ExpoModulesCore
import UIKit

public final class CircularMenuButtonModule: Module {
  public func definition() -> ModuleDefinition {
    Name("CircularMenuButton")

    View(CircularMenuButtonView.self) {
      Events("onButtonPress", "onButtonLongPress")

      Prop("systemImage") { (view: CircularMenuButtonView, value: String) in
        view.systemImage = value
      }

      Prop("variant") { (view: CircularMenuButtonView, value: String) in
        view.variant = CircularMenuButtonVariant(rawValue: value) ?? .glass
      }

      Prop("buttonSize") { (view: CircularMenuButtonView, value: Double) in
        view.buttonSize = CGFloat(max(1, value))
      }

      Prop("iconSize") { (view: CircularMenuButtonView, value: Double) in
        view.iconSize = CGFloat(max(1, value))
      }

      Prop("iconWeight") { (view: CircularMenuButtonView, value: String) in
        view.iconWeight = GlassButtonSupport.symbolWeight(from: value)
      }

      Prop("iconColor") { (view: CircularMenuButtonView, value: UIColor?) in
        view.iconColor = value
      }

      Prop("disabledIconColor") { (view: CircularMenuButtonView, value: UIColor?) in
        view.disabledIconColor = value
      }

      Prop("accentColor") { (view: CircularMenuButtonView, value: UIColor?) in
        view.accentColor = value
      }

      Prop("isDark") { (view: CircularMenuButtonView, value: Bool) in
        view.isDark = value
      }

      Prop("disabled") { (view: CircularMenuButtonView, value: Bool) in
        view.isButtonDisabled = value
      }

      Prop("hitSlop") { (view: CircularMenuButtonView, value: Double) in
        view.hitSlop = CGFloat(max(0, value))
      }

      Prop("longPressEnabled") { (view: CircularMenuButtonView, value: Bool) in
        view.longPressEnabled = value
      }

      Prop("longPressDelayMs") { (view: CircularMenuButtonView, value: Double) in
        view.longPressDelayMs = max(100, value)
      }

      Prop("hapticOnPress") { (view: CircularMenuButtonView, value: Bool) in
        view.hapticOnPress = value
      }

      Prop("label") { (view: CircularMenuButtonView, value: String?) in
        view.buttonAccessibilityLabel = value
      }

      Prop("hint") { (view: CircularMenuButtonView, value: String?) in
        view.buttonAccessibilityHint = value
      }

      OnViewDidUpdateProps { (view: CircularMenuButtonView) in
        view.applyPropsUpdate()
      }
    }

    View(AdjustButtonView.self) {
      ViewName("AdjustButton")
      Events("onButtonPress")

      Prop("systemImage") { (view: AdjustButtonView, value: String) in
        view.systemImage = value
      }

      Prop("title") { (view: AdjustButtonView, value: String) in
        view.title = value
      }

      Prop("variant") { (view: AdjustButtonView, value: String) in
        view.variant = AdjustButtonVariant(rawValue: value) ?? .accent
      }

      Prop("buttonWidth") { (view: AdjustButtonView, value: Double) in
        view.buttonWidth = CGFloat(max(1, value))
      }

      Prop("buttonHeight") { (view: AdjustButtonView, value: Double) in
        view.buttonHeight = CGFloat(max(1, value))
      }

      Prop("cornerRadius") { (view: AdjustButtonView, value: Double) in
        view.cornerRadius = CGFloat(max(0, value))
      }

      Prop("iconSize") { (view: AdjustButtonView, value: Double) in
        view.iconSize = CGFloat(max(1, value))
      }

      Prop("iconWeight") { (view: AdjustButtonView, value: String) in
        view.iconWeight = GlassButtonSupport.symbolWeight(from: value)
      }

      Prop("titleSize") { (view: AdjustButtonView, value: Double) in
        view.titleSize = CGFloat(max(1, value))
      }

      Prop("contentGap") { (view: AdjustButtonView, value: Double) in
        view.contentGap = CGFloat(max(0, value))
      }

      Prop("foregroundColor") { (view: AdjustButtonView, value: UIColor?) in
        view.foregroundColor = value
      }

      Prop("disabledForegroundColor") { (view: AdjustButtonView, value: UIColor?) in
        view.disabledForegroundColor = value
      }

      Prop("accentColor") { (view: AdjustButtonView, value: UIColor?) in
        view.accentColor = value
      }

      Prop("isDark") { (view: AdjustButtonView, value: Bool) in
        view.isDark = value
      }

      Prop("disabled") { (view: AdjustButtonView, value: Bool) in
        view.isButtonDisabled = value
      }

      Prop("hitSlop") { (view: AdjustButtonView, value: Double) in
        view.hitSlop = CGFloat(max(0, value))
      }

      Prop("hapticOnPress") { (view: AdjustButtonView, value: Bool) in
        view.hapticOnPress = value
      }

      Prop("label") { (view: AdjustButtonView, value: String?) in
        view.buttonAccessibilityLabel = value
      }

      Prop("hint") { (view: AdjustButtonView, value: String?) in
        view.buttonAccessibilityHint = value
      }

      OnViewDidUpdateProps { (view: AdjustButtonView) in
        view.applyPropsUpdate()
      }
    }
  }
}
