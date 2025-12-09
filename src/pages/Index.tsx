import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { Camera, Users, BarChart3, Clock, MapPin, CheckCircle, Award } from 'lucide-react';

const Index = () => {
  const { user, isAdmin } = useAuth();

  return (
    <div className="flex flex-col">
      {/* Hero Section - Inspired by 02 Innovation Lab */}
      <section className="relative min-h-screen overflow-hidden bg-primary py-20 lg:py-24">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0" style={{
            backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
            backgroundSize: '40px 40px'
          }} />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-16 items-center min-h-[80vh]">
            {/* Left Content */}
            <div className="text-white">
              {/* Main Heading */}
              <div className="mb-8">
                <p className="text-sm font-medium tracking-wider text-white/80 mb-4">(Our 3 I's)</p>
                <h1 className="font-display text-5xl font-bold leading-tight sm:text-6xl lg:text-7xl">
                  <span className="text-white">Track.</span>
                  <br />
                  <span className="text-accent">Verify.</span>
                  <br />
                  <span className="text-white">Secure.</span>
                </h1>
              </div>

              {/* Description */}
              <p className="text-lg text-white/90 mb-10 max-w-xl leading-relaxed">
                Empowering the next generation of tech innovators in Lafia, Nasarawa State.
                Smart face-based attendance tracking with location verification and time management.
              </p>

              {/* CTA Buttons - Only Mark Attendance */}
              <div className="flex flex-wrap gap-4">
                <Button
                  size="lg"
                  className="bg-accent hover:bg-accent/90 text-white font-semibold px-10 py-7 text-lg"
                  asChild
                >
                  <Link to="/attendance">
                    <Camera className="mr-2 h-6 w-6" />
                    Mark Attendance
                  </Link>
                </Button>
                {isAdmin && (
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-2 border-white text-white hover:bg-white hover:text-primary font-semibold px-10 py-7 text-lg"
                    asChild
                  >
                    {/* <Link to="/dashboard">
                      <BarChart3 className="mr-2 h-6 w-6" />
                      Dashboard
                    </Link> */}
                  </Button>
                )}
              </div>
            </div>

            {/* Right Image Grid */}
            {/* <div className="relative hidden lg:block">
              <div className="grid grid-cols-2 gap-4">
               
                <div className="aspect-square rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 p-8 flex items-center justify-center">
                  <Users className="h-20 w-20 text-white/60" />
                </div>
                <div className="aspect-square rounded-2xl bg-accent/20 backdrop-blur-sm border border-accent/30 p-8 flex items-center justify-center">
                  <Camera className="h-20 w-20 text-accent" />
                </div>
                <div className="aspect-square rounded-2xl bg-accent/20 backdrop-blur-sm border border-accent/30 p-8 flex items-center justify-center">
                  <MapPin className="h-20 w-20 text-accent" />
                </div>
                <div className="aspect-square rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 p-8 flex items-center justify-center">
                  <Award className="h-20 w-20 text-white/60" />
                </div>
              </div>
            </div> */}
          </div>
        </div>
      </section>

      {/* Features Section - No gap */}
      <section className="bg-primary/95 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
              Powerful Attendance Features
            </h2>
            <p className="mt-4 text-lg text-white/80 max-w-2xl mx-auto">
              Everything you need to manage TVET program attendance with security and precision
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={<Camera className="h-8 w-8" />}
              title="Face Recognition"
              description="AI-powered facial recognition for quick and accurate attendance marking using webcam technology."
            />
            <FeatureCard
              icon={<MapPin className="h-8 w-8" />}
              title="Location Verification"
              description="GPS-based location tracking ensures students are physically present at the hub before marking attendance."
            />
            <FeatureCard
              icon={<Clock className="h-8 w-8" />}
              title="Time Management"
              description="Admins set custom session times. Attendance only accepted during active hours to prevent fraud."
            />
            <FeatureCard
              icon={<Users className="h-8 w-8" />}
              title="Learner Management"
              description="Register and manage TVET participants with photos, course details, and comprehensive profiles."
            />
            <FeatureCard
              icon={<BarChart3 className="h-8 w-8" />}
              title="Real-time Dashboard"
              description="Monitor attendance logs in real-time with advanced filtering by course, date, and learner."
            />
            <FeatureCard
              icon={<Award className="h-8 w-8" />}
              title="Secure Access"
              description="Admin-only access to registration and dashboard with enterprise-grade authentication."
            />
          </div>
        </div>
      </section>

      {/* Stats Section - No gap */}
      <section className="bg-primary py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 md:grid-cols-3">
            <StatCard
              number="100%"
              label="Accurate Tracking"
              description="Face recognition with location verification"
            />
            <StatCard
              number="Real-time"
              label="Instant Updates"
              description="Live attendance monitoring and alerts"
            />
            <StatCard
              number="Secure"
              label="Data Protection"
              description="Enterprise-grade security and privacy"
            />
          </div>
        </div>
      </section>

      {/* Courses Section - No gap */}
      <section className="bg-primary/95 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
              TVET Courses Supported
            </h2>
            <p className="mt-4 text-lg text-white/80 max-w-2xl mx-auto">
              Track attendance for all tech training programs at 02 Innovation Lab
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <CourseCard
              title="Software Development"
              description="Web, mobile, and backend development skills"
              color="bg-blue-500"
              icon={<CheckCircle className="h-6 w-6" />}
            />
            <CourseCard
              title="Data Analysis"
              description="Data processing, visualization, and insights"
              color="bg-purple-500"
              icon={<CheckCircle className="h-6 w-6" />}
            />
            <CourseCard
              title="Graphic Design"
              description="Visual design, branding, and digital media"
              color="bg-pink-500"
              icon={<CheckCircle className="h-6 w-6" />}
            />
            <CourseCard
              title="No-Code Development"
              description="Building apps without traditional coding"
              color="bg-amber-500"
              icon={<CheckCircle className="h-6 w-6" />}
            />
          </div>
        </div>
      </section>

      {/* CTA Section - No gap */}
      <section className="bg-gradient-to-br from-primary to-primary/80 py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-3xl font-bold text-white sm:text-4xl lg:text-5xl mb-6">
            Ready to Get Started?
          </h2>
          <p className="text-lg text-white/90 mb-10 max-w-2xl mx-auto">
            Join the 02 Innovation Lab community and start tracking your attendance today.
          </p>
          <Button
            size="lg"
            className="bg-accent hover:bg-accent/90 text-white font-semibold px-10 py-7 text-lg"
            asChild
          >
            <Link to="/attendance">
              <Camera className="mr-2 h-6 w-6" />
              Mark Attendance Now
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
};

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="group rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm p-8 shadow-sm transition-all duration-300 hover:shadow-xl hover:-translate-y-1 hover:border-accent/50 hover:bg-white/10">
      <div className="mb-6 inline-flex h-16 w-16 items-center justify-center rounded-xl bg-accent/20 text-accent transition-all duration-300 group-hover:bg-accent group-hover:text-white group-hover:scale-110">
        {icon}
      </div>
      <h3 className="font-display text-xl font-bold text-white mb-3">{title}</h3>
      <p className="text-white/70 leading-relaxed">{description}</p>
    </div>
  );
}

function StatCard({ number, label, description }: { number: string; label: string; description: string }) {
  return (
    <div className="text-center">
      <div className="text-5xl font-bold text-accent mb-2">{number}</div>
      <div className="text-xl font-semibold text-white mb-2">{label}</div>
      <div className="text-white/80">{description}</div>
    </div>
  );
}

function CourseCard({ title, description, color, icon }: { title: string; description: string; color: string; icon: React.ReactNode }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10 p-6 shadow-sm transition-all duration-300 hover:shadow-xl hover:-translate-y-1 hover:border-accent/50 hover:bg-white/10">
      <div className={`absolute top-0 left-0 h-1.5 w-full ${color}`} />
      <div className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg ${color} text-white`}>
        {icon}
      </div>
      <h3 className="font-display text-lg font-bold text-white mb-2">{title}</h3>
      <p className="text-sm text-white/70 leading-relaxed">{description}</p>
    </div>
  );
}

export default Index;
