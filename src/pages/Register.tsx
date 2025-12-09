import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { WebcamCapture } from '@/components/WebcamCapture';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { COURSE_OPTIONS, TvetCourse } from '@/types/database';
import { UserPlus, Loader2, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Register() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [course, setCourse] = useState<TvetCourse | ''>('');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  if (!user || !isAdmin) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <h1 className="text-2xl font-bold text-foreground">Access Denied</h1>
        <p className="mt-2 text-muted-foreground">Only admins can register learners.</p>
        <Button variant="outline" className="mt-4" asChild>
          <Link to="/">Go Home</Link>
        </Button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName || !course || !capturedImage) {
      toast({
        title: 'Missing Information',
        description: 'Please fill in all required fields and capture a photo.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Upload the image to storage
      const fileName = `references/${Date.now()}-${fullName.replace(/\s+/g, '-').toLowerCase()}.jpg`;
      const base64Data = capturedImage.split(',')[1];
      const blob = await fetch(capturedImage).then(r => r.blob());

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('face-photos')
        .upload(fileName, blob, {
          contentType: 'image/jpeg',
        });

      if (uploadError) {
        throw new Error('Failed to upload photo: ' + uploadError.message);
      }

      // Get the public URL
      const { data: urlData } = supabase.storage
        .from('face-photos')
        .getPublicUrl(fileName);

      // Insert learner record
      const { error: insertError } = await supabase
        .from('learners')
        .insert({
          full_name: fullName,
          email: email || null,
          phone: phone || null,
          course_enrolled: course,
          reference_photo_url: urlData.publicUrl,
          registered_by: user.id,
        });

      if (insertError) {
        throw new Error('Failed to register learner: ' + insertError.message);
      }

      toast({
        title: 'Learner Registered',
        description: `${fullName} has been successfully registered.`,
      });

      // Reset form
      setFullName('');
      setEmail('');
      setPhone('');
      setCourse('');
      setCapturedImage(null);

    } catch (err) {
      console.error('Registration error:', err);
      toast({
        title: 'Registration Failed',
        description: err instanceof Error ? err.message : 'An unexpected error occurred',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-8">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/dashboard">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Link>
        </Button>
      </div>

      <div className="rounded-2xl border border-border bg-card p-8 shadow-lg">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <UserPlus className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-bold text-card-foreground">Register New Learner</h1>
          <p className="mt-2 text-muted-foreground">
            Add a TVET participant to the attendance system
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name *</Label>
              <Input
                id="fullName"
                type="text"
                placeholder="Enter learner's full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="course">Course Enrolled *</Label>
              <Select value={course} onValueChange={(val) => setCourse(val as TvetCourse)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a course" />
                </SelectTrigger>
                <SelectContent>
                  {COURSE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email (Optional)</Label>
              <Input
                id="email"
                type="email"
                placeholder="learner@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone (Optional)</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+234..."
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Reference Photo *</Label>
            <p className="text-sm text-muted-foreground mb-4">
              Capture a clear, front-facing photo of the learner for face recognition.
            </p>
            <WebcamCapture
              onCapture={setCapturedImage}
              capturedImage={capturedImage}
            />
          </div>

          <Button type="submit" variant="hero" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Registering...
              </>
            ) : (
              <>
                <UserPlus className="mr-2 h-4 w-4" />
                Register Learner
              </>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
