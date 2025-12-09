import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { WebcamCapture } from '@/components/WebcamCapture';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Learner, COURSE_LABELS } from '@/types/database';
import { Camera, CheckCircle, XCircle, ArrowLeft, Loader2, MapPin, Clock, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';

interface MatchResult {
  matched: boolean;
  learner_id: string | null;
  confidence: number;
  reason: string;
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

// Default Hub location coordinates (02 Innovation Hub, Lafia)
const DEFAULT_HUB_LOCATION = {
  latitude: 8.4833,
  longitude: 8.5167,
  radius: 0.1,
};

export default function Attendance() {
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [matchedLearner, setMatchedLearner] = useState<Learner | null>(null);
  const [learners, setLearners] = useState<Learner[]>([]);
  const [currentSession, setCurrentSession] = useState<AttendanceSession | null>(null);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [currentTime, setCurrentTime] = useState(new Date());
  const [isLocating, setIsLocating] = useState(false);

  const { user } = useAuth();
  const { toast } = useToast();

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch learners with reference photos
  useEffect(() => {
    const fetchLearners = async () => {
      const { data, error } = await supabase
        .from('learners')
        .select('*')
        .eq('is_active', true)
        .not('reference_photo_url', 'is', null);

      if (error) {
        console.error('Error fetching learners:', error);
        return;
      }

      setLearners(data || []);
    };

    fetchLearners();
  }, []);

  // Fetch current attendance session
  useEffect(() => {
    const fetchCurrentSession = async () => {
      const today = format(new Date(), 'yyyy-MM-dd');
      console.log('Fetching session for date:', today);

      const { data, error } = await supabase
        .from('attendance_sessions')
        .select('*')
        .eq('session_date', today)
        .eq('is_active', true)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching session:', error);
        return;
      }

      // console.log('Session found:', data);
      setCurrentSession(data);
    };

    fetchCurrentSession();
  }, []);

  const refreshLocation = () => {
    setIsLocating(true);
    setLocationError(null);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          setLocationError(null);
          setIsLocating(false);
          toast({
            title: "Location Updated",
            description: "Your location has been successfully verified.",
          });
        },
        (error) => {
          console.error('Geolocation error:', error);
          setLocationError('Unable to get your location. Please enable location services.');
          setIsLocating(false);
          toast({
            title: "Location Error",
            description: "Could not fetch your location. Please check browser permissions.",
            variant: "destructive"
          });
        }
      );
    } else {
      setLocationError('Geolocation is not supported by your browser.');
      setIsLocating(false);
    }
  };

  // Get user location on mount
  useEffect(() => {
    refreshLocation();
  }, []);

  // Calculate distance between two coordinates (Haversine formula)
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Convert 24-hour time to 12-hour format with AM/PM
  const formatTime12Hour = (time24: string): string => {
    const [hours, minutes] = time24.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  // Check if current time is within session time
  const isWithinSessionTime = (): boolean => {
    if (!currentSession) return false;

    const now = new Date();
    // Get current time in HH:MM:SS format (24-hour)
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const seconds = now.getSeconds().toString().padStart(2, '0');
    const currentTime = `${hours}:${minutes}:${seconds}`;


    return currentTime >= currentSession.start_time && currentTime <= currentSession.end_time;
  };

  const handleCapture = async (imageData: string) => {
    setCapturedImage(imageData);
    setIsProcessing(true);
    setMatchResult(null);
    setMatchedLearner(null);

    // Validate session time
    if (!currentSession) {
      toast({
        title: 'No Active Session',
        description: 'There is no active attendance session for today. Contact admin.',
        variant: 'destructive',
      });
      setIsProcessing(false);
      return;
    }

    if (!isWithinSessionTime()) {
      toast({
        title: 'Outside Session Time',
        description: `Attendance is only accepted between ${formatTime12Hour(currentSession.start_time)} and ${formatTime12Hour(currentSession.end_time)}.`,
        variant: 'destructive',
      });
      setIsProcessing(false);
      return;
    }

    // Validate location
    if (!userLocation) {
      toast({
        title: 'Location Required',
        description: locationError || 'Please enable location services to mark attendance.',
        variant: 'destructive',
      });
      setIsProcessing(false);
      return;
    }

    // Use session location if available, otherwise default
    const targetLat = currentSession.latitude ?? DEFAULT_HUB_LOCATION.latitude;
    const targetLng = currentSession.longitude ?? DEFAULT_HUB_LOCATION.longitude;
    const targetRadius = currentSession.radius ?? DEFAULT_HUB_LOCATION.radius;

    const distance = calculateDistance(
      userLocation.latitude,
      userLocation.longitude,
      targetLat,
      targetLng
    );

    if (distance > targetRadius) {
      toast({
        title: 'Location Verification Failed',
        description: `You are ${(distance * 1000).toFixed(0)}m away from the hub. Max allowed: ${(targetRadius * 1000).toFixed(0)}m.`,
        variant: 'destructive',
      });
      setIsProcessing(false);
      return;
    }

    if (learners.length === 0) {
      toast({
        title: 'No Learners Registered',
        description: 'Please register learners before marking attendance.',
        variant: 'destructive',
      });
      setIsProcessing(false);
      return;
    }

    try {
      // Prepare reference images for the edge function
      const referenceImages = learners.map((learner) => ({
        learner_id: learner.id,
        photo_url: learner.reference_photo_url,
      }));

      // Call the face-match edge function
      const { data, error } = await supabase.functions.invoke('face-match', {
        body: {
          captureImage: imageData,
          referenceImages,
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      const result = data as MatchResult;
      setMatchResult(result);

      if (result.matched && result.learner_id) {
        // Find the matched learner
        const matched = learners.find((l) => l.id === result.learner_id);
        setMatchedLearner(matched || null);

        // Record attendance
        const fileName = `captures/${Date.now()}-attendance.jpg`;
        const blob = await fetch(imageData).then((r) => r.blob());

        const { error: uploadError } = await supabase.storage
          .from('face-photos')
          .upload(fileName, blob, { contentType: 'image/jpeg' });

        if (uploadError) {
          console.error('Failed to upload capture:', uploadError);
        }

        const { data: urlData } = supabase.storage.from('face-photos').getPublicUrl(fileName);

        const { error: attendanceError } = await supabase.from('attendance').insert({
          learner_id: result.learner_id,
          capture_photo_url: urlData.publicUrl,
          match_confidence: result.confidence,
          notes: result.reason,
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          location_verified: true,
        });

        if (attendanceError) {
          throw new Error('Failed to record attendance: ' + attendanceError.message);
        }

        toast({
          title: 'Attendance Marked',
          description: `Welcome, ${matched?.full_name}! Attendance recorded successfully.`,
        });
      } else {
        toast({
          title: 'No Match Found',
          description: result.reason || 'Face not recognized. Please try again or contact admin.',
          variant: 'destructive',
        });
      }
    } catch (err) {
      console.error('Face match error:', err);
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Failed to process face matching',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const resetCapture = () => {
    setCapturedImage(null);
    setMatchResult(null);
    setMatchedLearner(null);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-8">
        <Button variant="ghost" size="sm" className="text-white hover:bg-white/10 hover:text-white" asChild>
          <Link to="/">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Home
          </Link>
        </Button>
      </div>

      <div className="rounded-2xl border border-border bg-card p-8 shadow-lg">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Camera className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-bold text-card-foreground">Mark Attendance</h1>
          <p className="mt-2 text-muted-foreground">
            Position your face in the camera and capture to mark attendance
          </p>

          {/* Live Clock */}
          <div className="mt-6 rounded-xl bg-primary/5 p-4 border border-primary/10">
            <div className="text-3xl font-bold text-primary font-mono">
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </div>
            <div className="text-sm font-medium text-muted-foreground mt-1">
              {currentTime.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </div>
          </div>

          {learners.length > 0 && (
            <p className="mt-4 text-sm text-muted-foreground">
              {learners.length} learner{learners.length !== 1 ? 's' : ''} registered
            </p>
          )}
        </div>

        {/* Status Indicators */}
        <div className="mb-6 space-y-3">
          {/* Location Status */}
          <div className={`flex items-center justify-between gap-2 rounded-lg border p-3 ${userLocation
            ? 'border-success/30 bg-success/10 text-success'
            : 'border-warning/30 bg-warning/10 text-warning'
            }`}>
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              <span className="text-sm font-medium">
                {userLocation
                  ? 'Location verified - You are at the hub'
                  : locationError || 'Checking location...'}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-2 hover:bg-background/20"
              onClick={refreshLocation}
              disabled={isLocating}
            >
              {isLocating ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            </Button>
          </div>

          {/* Session Time Status */}
          {currentSession ? (
            <div className={`rounded-lg border p-3 ${isWithinSessionTime()
              ? 'border-success/30 bg-success/10 text-success'
              : 'border-warning/30 bg-warning/10 text-warning'
              }`}>
              <div className="flex items-center gap-2 mb-2">
                <Clock className="h-5 w-5" />
                <span className="text-sm font-medium">
                  Session: {formatTime12Hour(currentSession.start_time)} - {formatTime12Hour(currentSession.end_time)}
                  {isWithinSessionTime() ? ' (Active)' : ' (Closed)'}
                </span>
              </div>
              <div className="text-xs opacity-80 ml-7">
                Current time: {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-destructive">
              <Clock className="h-5 w-5" />
              <span className="text-sm font-medium">
                No active session for today
              </span>
            </div>
          )}
        </div>

        {/* Debug Info (Temporary) */}
        {currentSession && userLocation && (
          <div className="mb-6 rounded-lg border border-muted bg-muted/50 p-3 text-xs font-mono">
            <p className="font-bold">Debug Location Info:</p>
            <p>User: {userLocation.latitude.toFixed(6)}, {userLocation.longitude.toFixed(6)}</p>
            <p>Hub : {currentSession.latitude?.toFixed(6)}, {currentSession.longitude?.toFixed(6)}</p>
            <p>Dist: {(calculateDistance(
              userLocation.latitude,
              userLocation.longitude,
              currentSession.latitude || 0,
              currentSession.longitude || 0
            ) * 1000).toFixed(2)}m</p>
            <p>Rad : {(currentSession.radius || 0) * 1000}m</p>
          </div>
        )}

        {!matchResult ? (
          <WebcamCapture
            onCapture={handleCapture}
            onRetake={resetCapture}
            capturedImage={capturedImage}
            isProcessing={isProcessing}
          />
        ) : (
          <div className="space-y-6">
            {/* Result Display */}
            <div
              className={`rounded-xl p-6 text-center ${matchResult.matched
                ? 'bg-success/10 border border-success/30'
                : 'bg-destructive/10 border border-destructive/30'
                }`}
            >
              {matchResult.matched ? (
                <>
                  <CheckCircle className="mx-auto h-16 w-16 text-success" />
                  <h2 className="mt-4 font-display text-2xl font-bold text-foreground">
                    Attendance Marked!
                  </h2>
                  {matchedLearner && (
                    <div className="mt-4">
                      <p className="text-lg font-medium">{matchedLearner.full_name}</p>
                      <p className="text-muted-foreground">
                        {COURSE_LABELS[matchedLearner.course_enrolled]}
                      </p>
                      <p className="mt-2 text-sm text-muted-foreground">
                        Confidence: {matchResult.confidence.toFixed(1)}%
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <XCircle className="mx-auto h-16 w-16 text-destructive" />
                  <h2 className="mt-4 font-display text-2xl font-bold text-foreground">
                    No Match Found
                  </h2>
                  <p className="mt-2 text-muted-foreground">{matchResult.reason}</p>
                </>
              )}
            </div>

            {/* Captured Image */}
            {capturedImage && (
              <div className="overflow-hidden rounded-xl">
                <img src={capturedImage} alt="Captured" className="w-full" />
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-center gap-4">
              <Button variant="hero" size="lg" onClick={resetCapture}>
                <Camera className="mr-2 h-5 w-5" />
                Mark Another
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
