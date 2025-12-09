import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { LogOut, LayoutDashboard, UserPlus, Camera, Menu, X } from 'lucide-react';
import { useState } from 'react';

const image = "https://02innovationslab.com/assets/Images/02%20Innovation%20logo.png"

export function Header() {
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  // Check if we are on an admin page
  const isAdminPage = location.pathname.startsWith('/dashboard') || location.pathname.startsWith('/register');

  return (
    <header className={`sticky top-0 z-50 w-full border-b backdrop-blur ${isAdminPage
      ? 'border-border bg-background/95 supports-[backdrop-filter]:bg-background/60'
      : 'border-white/10 bg-primary supports-[backdrop-filter]:bg-primary/95'
      }`}>
      <div className="container flex h-16 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-3">
          <img
            src={image}
            alt="02 Innovation Hubs"
            className={`h-10 w-auto object-contain ${!isAdminPage ? 'brightness-0 invert' : ''}`}
          />
          <div className="hidden sm:block">
            <h1 className={`font-display text-lg font-semibold ${isAdminPage ? 'text-foreground' : 'text-white'}`}>
              {isAdminPage ? 'Admin Dashboard' : 'Innovation Hubs'}
            </h1>
            <p className={`text-xs ${isAdminPage ? 'text-muted-foreground' : 'text-white/70'}`}>
              TVET Attendance System
            </p>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-2">
          {user ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                className={isAdminPage ? '' : "text-white hover:bg-white/10 hover:text-white"}
                asChild
              >
                <Link to="/attendance">
                  <Camera className="mr-2 h-4 w-4" />
                  Mark Attendance
                </Link>
              </Button>
              {isAdmin && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={isAdminPage ? '' : "text-white hover:bg-white/10 hover:text-white"}
                    asChild
                  >
                    <Link to="/register">
                      <UserPlus className="mr-2 h-4 w-4" />
                      Register Learner
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={isAdminPage ? '' : "text-white hover:bg-white/10 hover:text-white"}
                    asChild
                  >
                    <Link to="/dashboard">
                      <LayoutDashboard className="mr-2 h-4 w-4" />
                      Dashboard
                    </Link>
                  </Button>
                </>
              )}
              <Button
                variant="outline"
                size="sm"
                className={isAdminPage ? '' : "border-white/20 text-white hover:bg-white/10 hover:text-white"}
                onClick={handleSignOut}
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </Button>
            </>
          ) : (
            <p className="text-white hover:bg-accent/90 text-white">

            </p>
          )}
        </nav>

        {/* Mobile Menu Button */}
        <Button
          variant="ghost"
          size="icon"
          className={`md:hidden ${isAdminPage ? '' : 'text-white hover:bg-white/10'}`}
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className={`md:hidden border-t p-4 animate-fade-in ${isAdminPage ? 'border-border bg-background' : 'border-white/10 bg-primary'
          }`}>
          <nav className="flex flex-col gap-2">
            {user ? (
              <>
                <Button
                  variant="ghost"
                  className={`justify-start ${isAdminPage ? '' : 'text-white hover:bg-white/10 hover:text-white'}`}
                  asChild
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Link to="/attendance">
                    <Camera className="mr-2 h-4 w-4" />
                    Mark Attendance
                  </Link>
                </Button>
                {isAdmin && (
                  <>
                    <Button
                      variant="ghost"
                      className={`justify-start ${isAdminPage ? '' : 'text-white hover:bg-white/10 hover:text-white'}`}
                      asChild
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Link to="/register">
                        <UserPlus className="mr-2 h-4 w-4" />
                        Register Learner
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      className={`justify-start ${isAdminPage ? '' : 'text-white hover:bg-white/10 hover:text-white'}`}
                      asChild
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Link to="/dashboard">
                        <LayoutDashboard className="mr-2 h-4 w-4" />
                        Dashboard
                      </Link>
                    </Button>
                  </>
                )}
                <Button
                  variant="outline"
                  className={`justify-start ${isAdminPage ? '' : 'border-white/20 text-white hover:bg-white/10 hover:text-white'}`}
                  onClick={handleSignOut}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign Out
                </Button>
              </>
            ) : (
              <Button className="bg-accent hover:bg-accent/90 text-white" asChild onClick={() => setMobileMenuOpen(false)}>
                <Link to="/attendance">Mark Attendance</Link>
              </Button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
