# CloudLinux Node.js Selector setup

This repository is an npm-workspaces monorepo. The Node.js application is the NestJS API in `backend/`; `admin-web/` is a separate Next.js application and must be configured as a second Selector application if it is also hosted on this account.

## API application

### 1. Upload the repository files

Create an application directory outside the public document root when possible, for example:

```text
/home/CPANEL_USER/saic-campus
```

Upload the repository's root `package.json` and `package-lock.json`, plus the complete `backend/` directory (including `prisma/`, `prisma.config.ts`, and migrations). Do not upload any local `node_modules` directory or a `node_modules` file. The Selector owns that path and creates its symlink to the virtual environment.

### 2. Create the Selector application

In **Software → Setup Node.js App**, create an application with:

- **Node.js version:** 22 or newer (the root package requires `node >=22`).
- **Application mode:** Production.
- **Application root:** `saic-campus` (relative to your cPanel home directory; use the uploaded repository root).
- **Application URL:** the API hostname/path you intend to use, for example `api.example.com`.
- **Application startup file:** `backend/cloudlinux.cjs`.

Save the application, then use the command shown in the Selector banner to enter its virtual environment. Run:

```bash
npm ci
npm run prisma:generate --workspace=backend
npm run build --workspace=backend
```

The Selector can also run `npm ci` using **Run NPM Install**. Run the Prisma generation and build commands in its virtual environment terminal. `npm ci` uses the root lockfile and installs the monorepo workspaces; it does not require or create a tracked `node_modules` directory in source control. Do not run `npm install` if it removes or replaces the Selector-created `node_modules` symlink.

### 3. Set environment variables

Add these in the Selector's **Environment variables** panel. Use the production database connection and unique, random secrets of at least 32 characters:

```text
NODE_ENV=production
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public
JWT_ACCESS_SECRET=<unique random secret, 32+ characters>
JWT_REFRESH_SECRET=<different unique random secret, 32+ characters>
STORAGE_SIGNING_SECRET=<another unique random secret, 32+ characters>
```

Set any required storage, email, SMS, CORS, and other provider variables according to `backend/.env.example` and your chosen production services. Keep credentials out of uploaded source files and never use the example values.

### 4. Prepare the database and start

Apply migrations once from the virtual environment terminal:

```bash
npm --workspace=backend exec -- prisma migrate deploy
```

Run this with the production `DATABASE_URL` available in the shell environment. If the hosting account does not provide a suitable terminal, run the migration from a trusted deployment machine with the production `DATABASE_URL` instead. Do not run the development database setup/reset scripts against production.

Return to the Selector page and press **Restart** (or **Start App**). The startup file `backend/cloudlinux.cjs` is a CommonJS wrapper for Passenger; it imports the compiled ESM Nest API at `backend/dist/main.js` and calls its `bootstrap()` function. The API reads CloudLinux's `PORT` environment variable automatically. Passenger requires a CommonJS startup file for this project because the API is compiled as an ECMAScript module.

## Admin web application

The Next.js admin portal is a separate long-running Node application. Do not point the API Selector application at `admin-web/`. Deploy it as a separate Selector app only if the hosting plan supports another application, with its own application root, build output, startup configuration, and `API_BASE_URL` / `SESSION_SECRET` variables. The root workspace install/build flow above includes it as a workspace, but this guide's startup file runs only the API.

## Important checks

- The app root must contain the root `package.json` and `package-lock.json`; uploading only the `backend/` and `admin-web/` folders is insufficient for this workspace setup.
- Never create or upload a regular file or directory named `node_modules` in the application root. Let the Selector create and manage its symlink.
- The deployment needs outbound database connectivity and a PostgreSQL service. CloudLinux Node.js hosting alone does not provide the application's database.
- Build output (`backend/dist/`) must exist before starting the configured startup file.
