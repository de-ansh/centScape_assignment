# Centscape Wishlist App

A full-stack wishlist app with URL preview functionality, deep linking support, and local persistence.

## Project Structure

```
centscapeAssignment/
├── app/                    # React Native + Expo client app
├── server/                 # Node.js backend server
├── schemas/                # JSON schemas (to be implemented)
├── docs/                   # Documentation (to be implemented)
├── package.json            # Root package.json with workspace config
├── pnpm-workspace.yaml     # pnpm workspace configuration
└── README.md               # This file
```

## Stage 1: Project Setup & Structure ✅ COMPLETED

### What was accomplished:

1. **✅ Project Structure Initialized**
   - Created root directory with proper workspace structure
   - Set up `/app` directory for React Native + Expo
   - Set up `/server` directory for Node.js backend
   - Created `/schemas` and `/docs` directories

2. **✅ Root Package Configuration**
   - Initialized root package.json with workspace configuration
   - Added root scripts: `verify`, `dev:all`, `test:all`, `build:all`, `lint:all`, `format:all`, `clean:all`
   - Set up TypeScript configuration
   - Configured ESLint and Prettier
   - Added .gitignore and env.example files
   - Configured pnpm workspace with pnpm-workspace.yaml

3. **✅ Client App Setup**
   - Initialized Expo project with TypeScript template
   - Configured app package.json with required scripts
   - Installed necessary dependencies (navigation, storage, deep linking)
   - Set up TypeScript configuration
   - Configured Metro bundler
   - Fixed dependency version compatibility issues

4. **✅ Server Setup**
   - Initialized Node.js project with TypeScript
   - Configured server package.json with required scripts
   - Installed Express and related dependencies
   - Set up TypeScript configuration
   - Configured nodemon for development
   - Created basic server structure with health endpoint

5. **✅ Package Manager Configuration**
   - Verified pnpm 8.15.0 is installed
   - Configured pnpm workspace with pnpm-workspace.yaml
   - Set up .npmrc for pnpm configuration
   - Tested pnpm workspace functionality
   - All verify commands now pass successfully

### Key Features Implemented:

- **Monorepo Structure**: Using pnpm workspaces for efficient dependency management
- **TypeScript**: Full TypeScript support across client and server
- **Code Quality**: ESLint and Prettier configured for consistent code style
- **Development Workflow**: Hot reloading for both client (Expo) and server (nodemon)
- **Security**: Basic security middleware (helmet, CORS, rate limiting) in server
- **Health Check**: Server health endpoint for monitoring

### Available Commands:

```bash
# Root level commands
pnpm run verify        # Run verification across all workspaces
pnpm run dev:all      # Start both client and server in development mode
pnpm run test:all     # Run tests across all workspaces
pnpm run build:all    # Build all workspaces
pnpm run lint:all     # Lint all workspaces
pnpm run format:all   # Format code across all workspaces

# Client app commands
cd app
pnpm run start        # Start Expo development server
pnpm run android      # Run on Android
pnpm run ios          # Run on iOS
pnpm run web          # Run on web

# Server commands
cd server
pnpm run dev          # Start server with nodemon
pnpm run build        # Build TypeScript to JavaScript
pnpm run start        # Start production server
```

### Next Steps (Stage 2):

The project is now ready for Stage 2: Server Development, which includes:
- Implementing the URL preview endpoint
- HTML fetching and parsing
- Metadata extraction
- Security measures
- Testing infrastructure

## Development Setup

### Prerequisites:
- Node.js >= 18.0.0
- pnpm >= 8.0.0
- Expo CLI (for client development)

### Installation:
```bash
# Clone the repository
git clone <repository-url>
cd centscapeAssignment

# Install dependencies
pnpm install

# Verify setup
pnpm run verify

# Start development
pnpm run dev:all
```

### Environment Variables:
Copy `env.example` to `.env` and configure:
- Server port and host
- Rate limiting settings
- CORS origins
- Request timeouts

## Technology Stack

- **Package Manager**: pnpm with workspace support
- **Client**: React Native + Expo with TypeScript
- **Server**: Node.js + Express with TypeScript
- **Build Tools**: Metro bundler (client), ts-node (server)
- **Code Quality**: ESLint + Prettier
- **Testing**: Jest (configured, ready for implementation)

## Architecture

The app follows a clean architecture pattern:
- **Client**: React Native app with local storage and deep linking
- **Server**: RESTful API for URL preview functionality
- **Shared**: TypeScript types and schemas (to be implemented)
- **Communication**: HTTP API between client and server


