import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Shield, UserPlus, Trash2, Loader2, Search } from 'lucide-react';

interface UserWithRole {
  user_id: string;
  email: string;
  full_name: string | null;
  role: string | null;
  created_at: string;
}

export function AdminRoleManager() {
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchEmail, setSearchEmail] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();

  const fetchUsersWithRoles = async () => {
    setIsLoading(true);
    try {
      // Get all profiles with their roles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, full_name, created_at');

      if (profilesError) throw profilesError;

      // Get all admin roles
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');

      if (rolesError) throw rolesError;

      // Combine the data - we'll use user_id as email placeholder since we can't access auth.users
      const usersWithRoles: UserWithRole[] = (profiles || []).map((profile) => {
        const userRole = roles?.find((r) => r.user_id === profile.user_id);
        return {
          user_id: profile.user_id,
          email: profile.user_id, // Will show user_id, could be improved with a lookup
          full_name: profile.full_name,
          role: userRole?.role || null,
          created_at: profile.created_at,
        };
      });

      setUsers(usersWithRoles);
    } catch (err) {
      console.error('Error fetching users:', err);
      toast({
        title: 'Error',
        description: 'Failed to fetch users',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchUsersWithRoles();
    }
  }, [isOpen]);

  const grantAdminRole = async (userId: string) => {
    try {
      const { error } = await supabase.from('user_roles').insert({
        user_id: userId,
        role: 'admin',
      });

      if (error) {
        if (error.code === '23505') {
          toast({
            title: 'Already Admin',
            description: 'This user already has admin role',
          });
          return;
        }
        throw error;
      }

      toast({
        title: 'Admin Role Granted',
        description: 'User now has admin privileges',
      });
      fetchUsersWithRoles();
    } catch (err) {
      console.error('Error granting admin role:', err);
      toast({
        title: 'Error',
        description: 'Failed to grant admin role',
        variant: 'destructive',
      });
    }
  };

  const revokeAdminRole = async (userId: string) => {
    try {
      const { error } = await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId)
        .eq('role', 'admin');

      if (error) throw error;

      toast({
        title: 'Admin Role Revoked',
        description: 'User no longer has admin privileges',
      });
      fetchUsersWithRoles();
    } catch (err) {
      console.error('Error revoking admin role:', err);
      toast({
        title: 'Error',
        description: 'Failed to revoke admin role',
        variant: 'destructive',
      });
    }
  };

  const filteredUsers = users.filter(
    (user) =>
      user.full_name?.toLowerCase().includes(searchEmail.toLowerCase()) ||
      user.user_id.toLowerCase().includes(searchEmail.toLowerCase())
  );

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Shield className="mr-2 h-4 w-4" />
          Manage Admins
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Admin Role Management
          </DialogTitle>
          <DialogDescription>
            Grant or revoke admin privileges for registered users
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name..."
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-2">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : filteredUsers.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">
                No users found. Users need to sign up first.
              </p>
            ) : (
              filteredUsers.map((user) => (
                <div
                  key={user.user_id}
                  className="flex items-center justify-between rounded-lg border border-border p-3 bg-card"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">
                      {user.full_name || 'Unnamed User'}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      ID: {user.user_id.slice(0, 8)}...
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {user.role === 'admin' ? (
                      <>
                        <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                          Admin
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => revokeAdminRole(user.user_id)}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => grantAdminRole(user.user_id)}
                      >
                        <UserPlus className="mr-1 h-4 w-4" />
                        Make Admin
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="pt-4 border-t border-border">
            <p className="text-xs text-muted-foreground">
              <strong>Note:</strong> Users must first create an account through the login page before they can be granted admin access.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
