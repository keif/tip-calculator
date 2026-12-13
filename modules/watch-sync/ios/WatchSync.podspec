Pod::Spec.new do |s|
  s.name           = 'WatchSync'
  s.version        = '1.0.0'
  s.summary        = 'Sends scanned receipts to the watch app over Watch Connectivity'
  s.author         = ''
  s.homepage       = 'https://github.com/keif/tip-calculator'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.frameworks     = 'WatchConnectivity'

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.swift'
end
