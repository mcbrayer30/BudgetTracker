# Budget Tracker Pro

## Overview

Budget Tracker Pro is a comprehensive personal finance management application built as a full-stack web application. The system allows users to create and manage budget periods, categorize income and expenses, track spending across multiple paycheck periods, and import/export financial data via CSV files. The application provides detailed financial summaries and analytics to help users monitor their financial health and make informed budgeting decisions.

## Recent Changes (February 2025)

- ✅ Enhanced CSV import system with preview functionality and smart category matching
- ✅ Added comprehensive budget item editing with paycheck-period breakdown
- ✅ Implemented budget period creation modal for managing multiple time periods
- ✅ Added sample data population to demonstrate app functionality
- ✅ Improved category section with auto-expansion of populated categories
- ✅ Enhanced UI with paycheck date displays and improved visual hierarchy

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript for type safety and modern development
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Styling**: Tailwind CSS with CSS variables for consistent theming and responsive design
- **UI Components**: Radix UI primitives with shadcn/ui component system for accessible, customizable components
- **Build Tool**: Vite for fast development and optimized production builds

### Backend Architecture
- **Runtime**: Node.js with Express.js framework for REST API endpoints
- **Language**: TypeScript throughout the entire stack for consistency and type safety
- **API Design**: RESTful architecture with structured error handling and logging middleware
- **File Upload**: Multer middleware for CSV file processing and import functionality
- **Development**: Hot module replacement and development server integration with Vite

### Data Storage Solutions
- **Database**: PostgreSQL as the primary database with connection via Neon Database serverless
- **ORM**: Drizzle ORM for type-safe database operations and schema management
- **Schema**: Well-defined database schema with budget periods, categories, and budget items tables
- **Migrations**: Drizzle Kit for database migrations and schema synchronization
- **Fallback**: In-memory storage implementation for development and testing scenarios

### Authentication and Authorization
- **Session Management**: Express sessions with PostgreSQL session store (connect-pg-simple)
- **Security**: CORS configuration and secure session handling
- **Development**: Basic authentication setup ready for extension

### Data Processing and Import/Export
- **CSV Processing**: Custom CSV parser for importing budget data with category mapping
- **Data Validation**: Zod schemas for runtime type validation on both client and server
- **Export Functionality**: CSV export generation for budget data backup and analysis
- **File Handling**: Secure file upload and processing with proper error handling

## External Dependencies

### Database Services
- **Neon Database**: Serverless PostgreSQL hosting for production database management
- **PostgreSQL**: Primary database system with ACID compliance and relational data integrity

### UI and Styling Libraries
- **Radix UI**: Comprehensive set of accessible UI primitives for dialogs, dropdowns, tooltips, and form controls
- **Tailwind CSS**: Utility-first CSS framework with custom design system integration
- **Lucide React**: Icon library providing consistent iconography throughout the application
- **shadcn/ui**: Pre-built component library built on Radix UI with Tailwind styling

### Development and Build Tools
- **Vite**: Modern build tool with TypeScript support, hot reload, and optimized bundling
- **ESBuild**: Fast JavaScript bundler for production builds
- **PostCSS**: CSS processing with Tailwind CSS and Autoprefixer plugins

### Data Management Libraries
- **TanStack Query**: Server state management with caching, synchronization, and background updates
- **React Hook Form**: Form state management with validation integration
- **date-fns**: Date manipulation and formatting utilities

### File Processing
- **Multer**: Express middleware for handling multipart/form-data file uploads
- **CSV Processing**: Custom implementation for parsing and generating CSV files

### Validation and Type Safety
- **Zod**: Runtime type validation and schema definition
- **TypeScript**: Static type checking throughout the application stack
- **Drizzle Zod**: Integration between Drizzle ORM and Zod for schema validation