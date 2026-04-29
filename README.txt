CMS Frontend
============

A modern frontend application for a Content Management System (CMS), built with Vite and TypeScript. This project provides a responsive and modular interface for managing content efficiently.

------------------------------------------------------------
Project Structure
------------------------------------------------------------
cms-frontend/
│
├── node_modules/        → Project dependencies
├── public/              → Static assets (images, icons, etc.)
├── src/                 → Application source code
│
├── .gitignore           → Git ignore rules
├── eslint.config.js     → ESLint configuration
├── index.html           → Main HTML entry point
├── package.json         → Project metadata and scripts
├── package-lock.json    → Dependency lock file
├── tsconfig.json        → TypeScript configuration
├── tsconfig.app.json    → App-specific TypeScript settings
├── tsconfig.node.json   → Node-specific TypeScript settings
├── vite.config.js       → Vite build configuration

------------------------------------------------------------
Setup Instructions
------------------------------------------------------------

1. Prerequisites
   - Node.js (v18 or higher recommended)
   - npm or yarn

2. Download the zip

3. Install Dependencies
   npm install

4. Start the Development Server

   for Windows - first you have to go to Command Propt and run "ipconfig" 
   for Mac - you have to go to Terminal and run "ifconfig" 
   for Linux - you have to go to Terminal and run "ipconfig" 
   
  -Search for ipv4 address
  -Open cms-frontend and go to this path src/api/client.ts 
  -Replace baseUrl with your ipv4 address
  -baseURL: 'http://your ipv4 address/cms-api/public',

    npm run dev -- --host 0.0.0.0

------------------------------------------------------------
Configuration
------------------------------------------------------------

- vite.config.js     → Customize build settings and plugins
- tsconfig.json      → Adjust TypeScript compiler options
- eslint.config.js   → Modify linting rules

------------------------------------------------------------
Usage
------------------------------------------------------------

Once running, you can:
- Access the CMS dashboard via your browser
- Manage content, users, and settings through the UI
- Integrate with backend APIs (configure endpoints in src/config or environment files)

Login as student with sample credentials: 
email: swamnaing@gmail.com
password: 12345@Swam

Login as teacher with sample credentials:
email: davidbrown@gmail.com
password: 12345@David

Login as admin with sample credentials:
email: jtin@gmail.com
password: 12345@Jtin

------------------------------------------------------------
Common Commands
------------------------------------------------------------

 npm run dev -- --host 0.0.0.0 → Start development server

------------------------------------------------------------
Troubleshooting
------------------------------------------------------------

- If modules are missing, run "npm install" again.
- Clear cache with "npm cache clean --force" if build issues persist.
- Ensure your Node.js version matches the required range in package.json.

------------------------------------------------------------
Support
------------------------------------------------------------

For questions or issues, ask or contact the maintainer.