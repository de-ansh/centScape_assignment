const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Add support for monorepo
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, 'node_modules'),
  path.resolve(__dirname, 'app/node_modules'),
  path.resolve(__dirname, 'server/node_modules'),
];

// Ensure proper resolution of packages
config.resolver.platforms = ['ios', 'android', 'native', 'web'];

// Add support for workspace packages
config.watchFolders = [
  path.resolve(__dirname, 'app'),
  path.resolve(__dirname, 'server'),
];

module.exports = config;
