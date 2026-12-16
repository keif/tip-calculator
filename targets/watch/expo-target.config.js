/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
// Embeds the watch app in the iPhone app on `expo prebuild`. Version and build
// number are synced from app.json; the watch tests still build this folder on
// its own through TipCalculatorWatch/project.yml.
module.exports = {
  type: 'watch',
  name: 'TipCalculatorWatch',
  displayName: "Just Jason's Tip",
  bundleIdentifier: '.watchkitapp',
  deploymentTarget: '10.0',
  icon: './icon.png',
  frameworks: ['WatchConnectivity'],
};
