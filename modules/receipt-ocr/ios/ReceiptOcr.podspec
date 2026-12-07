Pod::Spec.new do |s|
  s.name           = 'ReceiptOcr'
  s.version        = '1.0.0'
  s.summary        = 'On-device receipt text recognition with Apple Vision'
  s.author         = ''
  s.homepage       = 'https://github.com/keif/tip-calculator'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.frameworks     = 'Vision', 'ImageIO'

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.swift'
end
