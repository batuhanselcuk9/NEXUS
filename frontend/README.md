# NexusReads - Frontend 📚✨

![Next.js](https://img.shields.io/badge/Next.js-14+-black?style=for-the-badge&logo=next.js)
![React](https://img.shields.io/badge/React-18-blue?style=for-the-badge&logo=react)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-black?style=for-the-badge&logo=framer)

Welcome to the frontend repository for **NexusReads**! NexusReads is a modern, AI-powered book tracking and discovery platform. It allows users to search for books, manage their personal library (shelves), get AI-driven recommendations, and interact with an intelligent librarian.

## 🚀 Key Features

- **Personalized Library Management**: Track books you are currently reading, have read, or want to read (Wishlist).
- **Global Book Search**: Seamlessly search through thousands of books powered by Google Books API (with Open Library fallback).
- **AI Librarian**: Interactive AI chat capabilities to get personalized book recommendations based on your taste.
- **Bilingual Support**: Full internationalization (i18n) support for Turkish and English languages.
- **Beautiful UI/UX**: Built with standard-setting modern web design, utilizing rich aesthetics, glassmorphism, dynamic animations (Framer Motion), and responsive layouts.
- **Dark & Light Themes**: Carefully curated, harmonious color palettes including a sleek dark mode.

## 🛠️ Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **UI Components**: [shadcn/ui](https://ui.shadcn.com/)
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Data Fetching**: [TanStack Query (React Query)](https://tanstack.com/query/latest)
- **State Management**: React Context API & Local Reducers
- **i18n**: [next-intl](https://next-intl-docs.vercel.app/)

## 📦 Getting Started

### Prerequisites

Ensure you have the following installed on your local machine:
- Node.js (v18.x or higher)
- npm or yarn or pnpm

### Installation

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install the dependencies:
   ```bash
   npm install
   ```

### Environment Variables

Create a `.env.local` file in the root of the `frontend` directory and configure the necessary environment variables. Example:

```env
NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1
NEXT_PUBLIC_DEFAULT_LOCALE=tr
```
*(Note: Ensure your backend FastAPI server is running locally on port 8080)*

### Running the Development Server

Start the application in development mode:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result. The page will auto-update as you edit the files.

## 📂 Project Structure

This project follows a feature-sliced design inspired architecture:

```text
frontend/
├── src/
│   ├── app/                # Next.js App Router (pages, layouts, routing)
│   ├── components/         # Reusable global UI components (shadcn/ui)
│   ├── entities/           # Business logic & models (Book, Shelf, User)
│   ├── features/           # Specific feature components (BookPreviewModal, etc.)
│   ├── shared/             # Shared utilities, hooks, API clients, and libs
│   └── widgets/            # Complex structural components (Header, Sidebar)
├── public/                 # Static assets
└── ...
```

## 🤝 Contributing

Contributions, issues, and feature requests are welcome! Feel free to check the issues page if you want to contribute.

## 📝 License

This project is proprietary and built for the NexusReads platform.
