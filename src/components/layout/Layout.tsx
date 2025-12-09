import { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Header } from './Header';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const isAdminPage = location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/register');

  return (
    <div className={`min-h-screen ${isAdminPage ? 'bg-background' : 'bg-primary'}`}>
      <Header />
      <main className={isAdminPage ? 'container px-4 py-8' : ''}>
        {children}
      </main>
      <footer className={`border-t py-8 ${isAdminPage
          ? 'border-border bg-muted/30'
          : 'border-white/10 bg-primary/95'
        }`}>
        <div className="container px-4 text-center">
          <p className={`text-sm ${isAdminPage ? 'text-muted-foreground' : 'text-white/90'}`}>
            © {new Date().getFullYear()} 02 InnovationsLab TVET Program • Nigeria
          </p>
          <p className={`mt-1 text-xs ${isAdminPage ? 'text-muted-foreground' : 'text-white/70'}`}>
            Lafia, Nasarawa State
          </p>
        </div>
      </footer>
    </div>
  );
}
