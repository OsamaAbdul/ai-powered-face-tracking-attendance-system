import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AdminRoleManager } from '@/components/AdminRoleManager';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Learner, Attendance, COURSE_LABELS, COURSE_OPTIONS, TvetCourse } from '@/types/database';
import { Users, Calendar, Search, UserPlus, RefreshCw, Clock, CheckCircle, Plus, MapPin, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

interface AttendanceRecord extends Attendance {
  learners?: Learner;
}

interface AttendanceSession {
  id: string;
  session_date: string;
  start_time: string;
  end_time: string;
  is_active: boolean;
  latitude?: number;
  longitude?: number;
  radius?: number;
}

export default function Dashboard() {
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [learners, setLearners] = useState<Learner[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [currentSession, setCurrentSession] = useState<AttendanceSession | null>(null);
  const [isSessionDialogOpen, setIsSessionDialogOpen] = useState(false);
  const [sessionStartTime, setSessionStartTime] = useState('09:00');
  const [sessionEndTime, setSessionEndTime] = useState('17:00');
  const [sessionLatitude, setSessionLatitude] = useState<string>('');
  const [sessionLongitude, setSessionLongitude] = useState<string>('');
  const [sessionRadius, setSessionRadius] = useState<string>('0.1');
  const [isLocating, setIsLocating] = useState(false);

  const { user, isAdmin } = useAuth();
  const { toast } = useToast();

  const fetchData = async () => {
    setIsLoading(true);
    try {
      // Fetch learners
      const { data: learnersData } = await supabase
        .from('learners')
        .select('*')
        .order('full_name');

      setLearners(learnersData || []);

      // Fetch attendance with learner details
      let query = supabase
        .from('attendance')
        .select('*, learners(*)')
        .order('check_in_time', { ascending: false });

      if (dateFilter) {
        query = query.eq('session_date', dateFilter);
      }

      const { data: attendanceData } = await query;

      setAttendance(attendanceData || []);
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [dateFilter]);

  // Subscribe to realtime attendance updates
  useEffect(() => {
    const channel = supabase
      .channel('attendance-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'attendance',
        },
        (payload) => {
          console.log('New attendance:', payload);
          fetchData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [dateFilter]);

  // Fetch current session
  useEffect(() => {
    const fetchSession = async () => {
      const { data, error } = await supabase
        .from('attendance_sessions')
        .select('*')
        .eq('session_date', dateFilter)
        .eq('is_active', true)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching session:', error);
        return;
      }

      setCurrentSession(data);
    };

    fetchSession();
  }, [dateFilter]);

  const getCurrentLocation = () => {
    setIsLocating(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setSessionLatitude(position.coords.latitude.toString());
          setSessionLongitude(position.coords.longitude.toString());
          setIsLocating(false);
          toast({
            title: "Location Captured",
            description: "Current coordinates set for the hub location.",
          });
        },
        (error) => {
          console.error('Geolocation error:', error);
          setIsLocating(false);
          toast({
            title: "Location Error",
            description: "Could not fetch location. Please enter manually.",
            variant: "destructive"
          });
        }
      );
    } else {
      setIsLocating(false);
      toast({
        title: "Not Supported",
        description: "Geolocation is not supported by your browser.",
        variant: "destructive"
      });
    }
  };

  // Create new attendance session
  const handleCreateSession = async () => {
    try {
      const lat = parseFloat(sessionLatitude);
      const lng = parseFloat(sessionLongitude);
      const rad = parseFloat(sessionRadius);

      if (sessionLatitude && isNaN(lat)) throw new Error("Invalid Latitude");
      if (sessionLongitude && isNaN(lng)) throw new Error("Invalid Longitude");

      const { error } = await supabase.from('attendance_sessions').insert({
        session_date: dateFilter,
        start_time: sessionStartTime,
        end_time: sessionEndTime,
        is_active: true,
        latitude: sessionLatitude ? lat : null,
        longitude: sessionLongitude ? lng : null,
        radius: sessionRadius ? rad : 0.1,
      });

      if (error) throw error;

      toast({
        title: 'Session Created',
        description: `Attendance session created for ${dateFilter}`,
      });

      setIsSessionDialogOpen(false);

      // Refresh session data
      const { data } = await supabase
        .from('attendance_sessions')
        .select('*')
        .eq('session_date', dateFilter)
        .eq('is_active', true)
        .single();

      setCurrentSession(data);
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to create session',
        variant: 'destructive',
      });
    }
  };

  // Delete attendance session
  const handleDeleteSession = async () => {
    if (!currentSession) return;

    try {
      const { error } = await supabase
        .from('attendance_sessions')
        .update({ is_active: false })
        .eq('id', currentSession.id);

      if (error) throw error;

      toast({
        title: 'Session Deleted',
        description: 'The attendance session has been closed.',
      });

      setCurrentSession(null);
      setIsSessionDialogOpen(false);
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to delete session',
        variant: 'destructive',
      });
    }
  };

  // Filter attendance records
  const filteredAttendance = attendance.filter((record) => {
    const learner = record.learners;
    if (!learner) return false;

    const matchesSearch = learner.full_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCourse = courseFilter === 'all' || learner.course_enrolled === courseFilter;

    return matchesSearch && matchesCourse;
  });

  // Convert 24-hour time to 12-hour format with AM/PM
  const formatTime12Hour = (time24: string): string => {
    const [hours, minutes] = time24.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  // Stats
  const todayAttendance = attendance.length;
  const uniqueLearners = new Set(attendance.map((a) => a.learner_id)).size;
  const totalLearners = learners.length;

  if (!user || !isAdmin) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-2xl font-bold text-foreground">Access Denied</h1>
        <p className="mt-2 text-muted-foreground">Only admins can access the dashboard.</p>
        <Button variant="outline" className="mt-4" asChild>
          <Link to="/">Go Home</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">Admin Dashboard</h1>
          <p className="mt-1 text-muted-foreground">Monitor attendance and manage learners</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={fetchData} disabled={isLoading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          {/* Session Management Dialog */}
          <Dialog open={isSessionDialogOpen} onOpenChange={setIsSessionDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Clock className="mr-2 h-4 w-4" />
                {currentSession ? 'View Session' : 'Create Session'}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Attendance Session Management</DialogTitle>
                <DialogDescription>
                  {currentSession
                    ? `Current session: ${formatTime12Hour(currentSession.start_time)} - ${formatTime12Hour(currentSession.end_time)}`
                    : 'Create a new attendance session for today'}
                </DialogDescription>
              </DialogHeader>
              {!currentSession && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="start-time">Start Time</Label>
                      <Input
                        id="start-time"
                        type="time"
                        value={sessionStartTime}
                        onChange={(e) => setSessionStartTime(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="end-time">End Time</Label>
                      <Input
                        id="end-time"
                        type="time"
                        value={sessionEndTime}
                        onChange={(e) => setSessionEndTime(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-3 border-t pt-3">
                    <Label>Hub Location (Optional)</Label>
                    <p className="text-xs text-muted-foreground">
                      Set the location where students must be to mark attendance.
                    </p>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={getCurrentLocation}
                      disabled={isLocating}
                    >
                      {isLocating ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : <MapPin className="mr-2 h-4 w-4" />}
                      Use Current Location
                    </Button>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="lat" className="text-xs">Latitude</Label>
                        <Input
                          id="lat"
                          placeholder="e.g. 8.4833"
                          value={sessionLatitude}
                          onChange={(e) => setSessionLatitude(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="lng" className="text-xs">Longitude</Label>
                        <Input
                          id="lng"
                          placeholder="e.g. 8.5167"
                          value={sessionLongitude}
                          onChange={(e) => setSessionLongitude(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="radius" className="text-xs">Radius (km)</Label>
                      <Input
                        id="radius"
                        type="number"
                        step="0.01"
                        value={sessionRadius}
                        onChange={(e) => setSessionRadius(e.target.value)}
                      />
                    </div>
                  </div>

                  <Button onClick={handleCreateSession} className="w-full" variant="hero">
                    <Plus className="mr-2 h-4 w-4" />
                    Create Session
                  </Button>
                </div>
              )}
              {currentSession && (
                <div className="space-y-4">
                  <div className="rounded-lg border border-success/30 bg-success/10 p-4 text-success">
                    <p className="font-medium">Active Session</p>
                    <p className="mt-1 text-sm">
                      Students can mark attendance between {formatTime12Hour(currentSession.start_time)} and {formatTime12Hour(currentSession.end_time)}
                    </p>
                  </div>
                  {currentSession.latitude && (
                    <div className="rounded-lg border border-border p-3 text-sm">
                      <p className="font-medium mb-1">Location Restriction Active</p>
                      <p className="text-muted-foreground">
                        Lat: {currentSession.latitude}, Lng: {currentSession.longitude}
                        <br />
                        Radius: {currentSession.radius}km
                      </p>
                    </div>
                  )}
                  <Button
                    onClick={handleDeleteSession}
                    variant="destructive"
                    className="w-full"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Close Session
                  </Button>
                </div>
              )}
            </DialogContent>
          </Dialog>

          <AdminRoleManager />
          <Button variant="hero" asChild>
            <Link to="/register">
              <UserPlus className="mr-2 h-4 w-4" />
              Register Learner
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<CheckCircle className="h-6 w-6" />}
          label="Today's Check-ins"
          value={todayAttendance}
          color="text-success"
          bgColor="bg-success/10"
        />
        <StatCard
          icon={<Users className="h-6 w-6" />}
          label="Unique Learners Today"
          value={uniqueLearners}
          color="text-info"
          bgColor="bg-info/10"
        />
        <StatCard
          icon={<Users className="h-6 w-6" />}
          label="Total Registered"
          value={totalLearners}
          color="text-primary"
          bgColor="bg-primary/10"
        />
        <StatCard
          icon={<Clock className="h-6 w-6" />}
          label="Attendance Rate"
          value={totalLearners > 0 ? `${Math.round((uniqueLearners / totalLearners) * 100)}%` : '0%'}
          color="text-accent"
          bgColor="bg-accent/10"
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by learner name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={courseFilter} onValueChange={setCourseFilter}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Filter by course" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Courses</SelectItem>
            {COURSE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="w-full sm:w-48"
        />
      </div>

      {/* Attendance Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border">
          <h2 className="font-display text-lg font-semibold">Attendance Log</h2>
          <p className="text-sm text-muted-foreground">
            {filteredAttendance.length} record{filteredAttendance.length !== 1 ? 's' : ''} found
          </p>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Learner</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Check-in Time</TableHead>
                <TableHead>Confidence</TableHead>
                <TableHead>Photo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAttendance.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No attendance records found
                  </TableCell>
                </TableRow>
              ) : (
                filteredAttendance.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell className="font-medium">
                      {record.learners?.full_name || 'Unknown'}
                    </TableCell>
                    <TableCell>
                      {record.learners ? (
                        <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
                          {COURSE_LABELS[record.learners.course_enrolled]}
                        </span>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell>
                      {format(new Date(record.check_in_time), 'HH:mm:ss')}
                    </TableCell>
                    <TableCell>
                      {record.match_confidence ? (
                        <span
                          className={`font-medium ${record.match_confidence >= 85
                            ? 'text-success'
                            : record.match_confidence >= 70
                              ? 'text-warning'
                              : 'text-destructive'
                            }`}
                        >
                          {record.match_confidence.toFixed(1)}%
                        </span>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell>
                      {record.capture_photo_url ? (
                        <img
                          src={record.capture_photo_url}
                          alt="Capture"
                          className="h-10 w-10 rounded-lg object-cover"
                        />
                      ) : (
                        '-'
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Learners List */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border">
          <h2 className="font-display text-lg font-semibold">Registered Learners</h2>
          <p className="text-sm text-muted-foreground">{learners.length} learners registered</p>
        </div>
        <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {learners.map((learner) => (
            <div
              key={learner.id}
              className="flex items-center gap-3 rounded-lg border border-border p-3"
            >
              {learner.reference_photo_url ? (
                <img
                  src={learner.reference_photo_url}
                  alt={learner.full_name}
                  className="h-12 w-12 rounded-lg object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted">
                  <Users className="h-6 w-6 text-muted-foreground" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{learner.full_name}</p>
                <p className="text-xs text-muted-foreground">
                  {COURSE_LABELS[learner.course_enrolled]}
                </p>
              </div>
              <span
                className={`h-2 w-2 rounded-full ${learner.is_active ? 'bg-success' : 'bg-muted'
                  }`}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
  bgColor,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
  bgColor: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-4">
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${bgColor} ${color}`}>
          {icon}
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold text-card-foreground">{value}</p>
        </div>
      </div>
    </div>
  );
}
