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
  }
}
