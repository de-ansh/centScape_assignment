const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Add support for monorepo
config.resolver.nodeModulesPaths = [
  __dirname + '/node_modules',
  __dirname + '/../node_modules',
];

// Ensure proper resolution of packages
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

module.exports = config;
