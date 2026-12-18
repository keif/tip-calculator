Pod::Spec.new do |s|
  s.name           = 'TipJar'
  s.version        = '1.0.0'
  s.summary        = 'Optional tips for the developer, sold as consumable in-app purchases'
  s.author         = ''
  s.homepage       = 'https://github.com/keif/tip-calculator'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.frameworks     = 'StoreKit'

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.swift'
end
