# VirtualLab - AI-Powered Research Platform

## Overview

VirtualLab is a web-based research platform that democratizes access to scientific experimentation through customizable virtual labs in biology and chemistry, combined with AI-powered research assistance. The platform allows researchers, students, and scientists to design experiments, simulate results, and collaborate on protocols in a seamless virtual environment.

**Key Features:**
- Virtual lab builder with drag-and-drop equipment
- AI-powered research assistant for experiment guidance
- Protocol management and sharing
- Real-time chemical reaction simulation
- Secure user authentication via Replit Auth

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework:** React 18 with TypeScript
- **Routing:** Wouter for lightweight client-side routing
- **State Management:** TanStack React Query for server state
- **UI Components:** shadcn/ui built on Radix UI primitives
- **Styling:** Tailwind CSS with custom scientific dark theme
- **Animations:** Framer Motion for page transitions
- **Drag & Drop:** react-draggable for lab equipment positioning
- **File Uploads:** Uppy with AWS S3 presigned URL flow

### Backend Architecture
- **Runtime:** Node.js with Express
- **Language:** TypeScript with ESM modules
- **Build Tool:** Vite for frontend, esbuild for server bundling
- **API Design:** RESTful endpoints defined in shared routes with Zod validation

### Data Layer
- **Database:** PostgreSQL via Drizzle ORM
- **Schema Location:** `shared/schema.ts` with models in `shared/models/`
- **Migrations:** Drizzle Kit with `db:push` command

### Authentication
- **Provider:** Replit Auth via OpenID Connect
- **Session Storage:** PostgreSQL-backed sessions using connect-pg-simple
- **User Management:** Automatic user upsert on login

### AI Integration
- **Provider:** OpenAI API via Replit AI Integrations
- **Features:** Chat assistant, image generation, chemical reaction simulation
- **Chat Storage:** Conversations and messages stored in PostgreSQL

### Project Structure
```
├── client/src/          # React frontend
│   ├── components/      # UI components including shadcn/ui
│   ├── hooks/           # Custom React hooks
│   ├── pages/           # Route page components
│   └── lib/             # Utilities and query client
├── server/              # Express backend
│   ├── replit_integrations/  # Auth, chat, image, object storage
│   └── routes.ts        # API route definitions
├── shared/              # Shared types and schemas
│   ├── schema.ts        # Drizzle database schema
│   ├── routes.ts        # API route definitions with Zod
│   └── models/          # Domain models (auth, chat)
└── migrations/          # Database migrations
```

## External Dependencies

### Database
- **PostgreSQL:** Primary data store, connection via `DATABASE_URL` environment variable

### AI Services
- **OpenAI API:** Used for chat completions, image generation, and reaction simulation
- **Environment Variables:** `AI_INTEGRATIONS_OPENAI_API_KEY`, `AI_INTEGRATIONS_OPENAI_BASE_URL`

### Authentication
- **Replit Auth (OIDC):** User authentication and session management
- **Environment Variables:** `ISSUER_URL`, `REPL_ID`, `SESSION_SECRET`

### Object Storage
- **Google Cloud Storage:** File uploads via presigned URLs
- **Client:** `@google-cloud/storage` with Replit sidecar endpoint for credentials

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit`: Database ORM and migrations
- `openai`: AI API client
- `passport` / `openid-client`: Authentication
- `@tanstack/react-query`: Data fetching and caching
- `@radix-ui/*`: Accessible UI primitives
- `@uppy/*`: File upload handling
- `framer-motion`: Animations
- `react-draggable`: Drag and drop functionality
- `zod`: Schema validation