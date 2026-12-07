# SmartTrip

Intelligent Travel Booking & Personalized Trip Planning Platform

## Project Structure

This is a monorepo containing the following components:

- `/frontend`: React + Vite application for the user and admin interfaces.
- `/backend`: Node.js + Express + Prisma REST API.
- `/docs`: Documentation and architecture diagrams.

## Prerequisites

- Node.js (v24 or later)
- PostgreSQL (v18 or later)

## Getting Started

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up your environment variables:
   Copy `.env.example` to `.env` and configure your `DATABASE_URL`.
   ```bash
   cp .env.example .env
   ```
4. Initialize the Prisma database (run migrations once schemas are added):
   ```bash
   npx prisma migrate dev
   ```
5. Start the development server:
   ```bash
   npm run dev
   ```
   The backend will run on `http://localhost:5000`. A health check is available at `/api/v1/health`.

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables:
   Copy `.env.example` to `.env`.
   ```bash
   cp .env.example .env
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
   The frontend will run on `http://localhost:5173`.
   3. AWS Services Used

AWS Service

Purpose

AWS Amplify

Frontend hosting

AWS App Runner

Backend deployment

Amazon RDS

PostgreSQL database hosting

Amazon VPC

Network infrastructure

AWS Security Groups

Network access control

4. Deployment Architecture

The application follows this architecture:

              GitHub Repository
                     |
          integration/smarttrip
                     |
             AWS Deployment
                     |
          ---------------------
          |                   |
      AWS Amplify         AWS App Runner
       Frontend             Backend
                               |
                         Prisma ORM
                               |
                         Amazon RDS
                          PostgreSQL

5. Prerequisites

Before deployment, ensure that you have:

An active AWS account.

GitHub repository access.

Access to the integration/smarttrip branch.

Node.js and npm.

PostgreSQL database configuration.

Required environment variables.

Prisma ORM dependencies.

6. GitHub Integration

Open AWS Management Console.

Navigate to AWS Amplify.

Select New App.

Choose GitHub as the source provider.

Authorize AWS Amplify to access the repository.

Select the SmartTrip repository.

Select the integration/smarttrip branch.

Configure the frontend build settings.

Deploy the application.

7. Backend Deployment

The backend uses Node.js and Express.js.

Start command:

npm start

The command executes:

node src/server.js

Deploy the backend using AWS App Runner.

Configure the following:

Source repository.

Deployment branch.

Runtime configuration.

Build and start commands.

Environment variables.

Port configuration.

8. PostgreSQL Database Configuration

SmartTrip uses PostgreSQL with Prisma ORM.

Create a PostgreSQL database using Amazon RDS.

Configure the production database connection using:

DATABASE_URL="postgresql://USERNAME:PASSWORD@HOST:5432/DATABASE_NAME"

Keep database credentials secure and never commit production credentials to GitHub.

9. Prisma Configuration

Install project dependencies:

npm install

Generate Prisma Client:

npx prisma generate

Apply production database migrations:

npx prisma migrate deploy

Run database seed only if required:

npx prisma db seed

10. Environment Variables

Configure the required environment variables in AWS.

Examples:

PORT=5000
DATABASE_URL=
JWT_SECRET=

Other environment variables may be required for:

Google Authentication

Razorpay Payment Gateway

Email Configuration

External APIs

Use the project's .env.example as the source for the complete list.

11. Deployment Verification

After deployment, verify:

Frontend website loads successfully.

Backend API responds correctly.

Backend connects to PostgreSQL.

Prisma queries execute successfully.

User authentication works.

Database operations work.

Frontend communicates with backend APIs.

12. Security Considerations

Never upload .env files to GitHub.

Use secure environment variables.

Restrict database access using security groups.

Do not expose PostgreSQL publicly unless absolutely necessary.

Use HTTPS for application communication.

Keep API credentials confidential.

13. Deployment Status

Deployment status: To be updated after successful AWS deployment.

Frontend URL: To be added.

Backend URL: To be added.

Database: Amazon RDS PostgreSQL.

Project Name: SmartTrip
Deployment Platform: Amazon Web Services (AWS)
Source Code: GitHub
Deployment Branch: integration/smarttrip

