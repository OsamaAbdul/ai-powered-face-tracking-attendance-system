# Hub Attendance System

A modern, AI-powered attendance tracking application that leverages facial recognition and geolocation technology to ensure accurate and secure attendance verification at designated hubs.

## 🚀 Overview

The Hub Attendance System is designed to streamline the attendance process by combining biometric verification with location-based services. Users can mark their attendance only when they are physically present at a hub and their face matches their registered profile. Administrators have a dedicated portal to manage sessions, view records, and monitor hub activity.

## ✨ Key Features

- **🤖 AI-Powered Face Recognition**: Utilizes advanced face tracking to verify user identity before marking attendance, preventing buddy punching.
- **📍 Geolocation Geofencing**: Enforces location boundaries, ensuring users are within the specific radius of a hub (e.g., Nasarawa Ecopoints Hub) to mark attendance.
- **🔐 Role-Based Authentication**: Secure login and registration flows for Students/Users and Administrators.
- **📊 Admin Dashboard**: A comprehensive interface for admins to manage attendance sessions, view logs, and oversee hub operations.
- **📱 Mobile-First Design**: Fully responsive UI optimized for mobile devices, featuring a modern, glassmorphism-inspired aesthetic.
- **⚡ Real-time Updates**: Instant feedback and state management using Supabase and React Query.

## 🛠️ Tech Stack

- **Frontend**: React (Vite), TypeScript
- **Styling**: Tailwind CSS, Shadcn UI, Lucide Icons
- **Backend & Database**: Supabase (PostgreSQL, Auth, Storage)
- **AI/ML**: Face-api.js (or similar library for client-side face detection)
- **State Management**: TanStack Query (React Query)
- **Routing**: React Router DOM

## ⚙️ Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js** (v16 or higher)
- **npm** or **yarn**
- A **Supabase** project account

## 🚀 Getting Started

### 1. Clone the Repository
```bash
git clone [https://github.com/your-username/hub-attendance.git](https://github.com/your-username/hub-attendance.git)
cd hub-attendance

2. Install Dependencies
npm install

3. Environment Configuration
Create a .env or .env.local file in the root directory and add your Supabase credentials:

VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

4. Database Setup
This project uses Supabase. You need to apply the database migrations to set up the schema (tables for profiles, attendance_sessions, logs, etc.).

If you have the Supabase CLI installed:
```bash
supabase db push
```
Alternatively, copy the SQL contents from supabase/migrations/ (e.g., 20251208094500_add_attendance_sessions.sql) and run them in the Supabase SQL Editor.

5. Run the Application
Start the local development server:
npm run dev

The app should now be running at http://localhost:8080 (or the port shown in your terminal).

📂 Project Structure
```
hub-attendance/
├── src/
│   ├── components/      # Reusable UI components (Layout, Forms, etc.)
│   ├── pages/           # Application pages (Index, Login, AdminLogin, etc.)
│   ├── lib/             # Utilities and Supabase client configuration
│   ├── hooks/           # Custom React hooks
│   └── App.tsx          # Main application entry point
├── supabase/
│   └── migrations/      # SQL migration files for Database schema
├── public/              # Static assets
└── package.json         # Project dependencies and scripts
```
🤝 Contributing
Contributions are welcome! Please follow these steps:

Fork the repository.
Create a new branch (git checkout -b feature/YourFeature).
Commit your changes (git commit -m 'Add some feature').
Push to the branch (git push origin feature/YourFeature).
Open a Pull Request.
📄 License
This project is licensed under the MIT License - see the 
LICENSE
 file for details.

 
**To enable me to edit files in the future:**
Please go to **File > Add Folder to Workspace...** in your editor and select the `hub-attendance` folder.