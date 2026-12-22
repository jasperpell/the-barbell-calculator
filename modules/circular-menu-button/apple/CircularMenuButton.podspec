Pod::Spec.new do |s|
  s.name           = 'CircularMenuButton'
  s.version        = '1.0.0'
  s.summary        = 'Native circular glass and accent menu button for iOS.'
  s.description    = 'UIKit circular menu button using Liquid Glass on iOS 26+ with ultra-thin material fallback on earlier iOS versions.'
  s.author         = ''
  s.homepage       = 'https://github.com/jasperpell/the-barbell-calculator'
  s.platforms      = {
    :ios => '16.4'
  }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift}"
end
