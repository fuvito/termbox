const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)
// bundled glossaries are shipped as assets
config.resolver.assetExts.push('csv')

module.exports = config
