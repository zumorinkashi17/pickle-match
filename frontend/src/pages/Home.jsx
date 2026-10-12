import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { motion } from "motion/react";
import { publicService } from "../services/publicService";
import { ArrowRight, Users, CalendarPlus, Bell, Shield, Sparkle, Lightning, MapPin, Clock } from "@phosphor-icons/react";

const features = [
  {
    icon: Users,
    title: "Find Your Level",
    description: "Smart matching pairs you with players of similar skill. No more mismatched games.",
    image: "/find-your-level.jpg",
  },
  {
    icon: CalendarPlus,
    title: "Organize Effortlessly",
    description: "Create sessions in seconds. Manage RSVPs, waitlists, and court assignments automatically.",
    image: "/organize-effortlessly.jpg",
  },
  {
    icon: Bell,
    title: "Never Miss a Game",
    description: "Real-time notifications for join requests, schedule changes, and upcoming matches.",
    image: "/never-miss-a-game.jpg",
  },
];

const benefits = [
  { icon: Shield, title: "Verified Venues", description: "Every court is vetted by our team for quality and safety." },
  { icon: Sparkle, title: "Skill-Based Matching", description: "Our algorithm ensures balanced, competitive games every time." },
  { icon: Lightning, title: "Instant Booking", description: "Reserve your spot in two taps. No phone calls, no hassle." },
];

function formatNumber(num) {
  if (num == null || isNaN(num)) return "—";
  if (num >= 1000000) return (num / 1000000).toFixed(1) + "M+";
  if (num >= 1000) return (num / 1000).toFixed(1) + "K+";
  return num.toString();
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export function Home() {
  const { isAuthenticated } = useAuth();
  const [stats, setStats] = useState(null);
  const [featuredSessions, setFeaturedSessions] = useState([]);
  const [featuredVenues, setFeaturedVenues] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await publicService.getStats();
        setStats(response.data.overview);
        setFeaturedSessions(response.data.featured_sessions || []);
        setFeaturedVenues(response.data.featured_venues || []);
      } catch (err) {
        console.error("Failed to fetch landing page data:", err);
      }
    };
    fetchData();
  }, []);

  const dynamicStats = stats ? [
    { value: formatNumber(stats.total_players), label: "Active Players" },
    { value: formatNumber(stats.active_venues ?? stats.total_venues), label: "Courts Listed" },
    { value: formatNumber(stats.completed_sessions), label: "Games Completed" },
    { value: formatNumber(stats.sessions_this_week), label: "Games This Week" },
  ] : [
    { value: "—", label: "Active Players" },
    { value: "—", label: "Courts Listed" },
    { value: "—", label: "Games Completed" },
    { value: "—", label: "Games This Week" },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative min-h-[100dvh] flex items-center pt-16 lg:pt-0 overflow-hidden">
        <div className="container-page">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left: Copy */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-xl mx-auto lg:mx-0"
            >
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-lime-bg)] text-[var(--color-lime-hover)] text-sm font-medium mb-6 animate-fade-in" style={{ animationDelay: "0.1s" }}>
                <Sparkle size={14} weight="bold" />
                <span>New: Skill-based matchmaking</span>
              </span>

              <h1 className="text-balance mb-6">
                Find Your Perfect
                <br />
                <span className="text-[var(--color-lime-hover)]">Pickleball Match</span>
              </h1>

              <p className="text-lg text-[var(--color-text-muted)] leading-relaxed mb-8 max-w-lg">
                Connect with players at your level, join games with open spots, and organize sessions in seconds. The court is waiting.
              </p>

              <div className="flex flex-col sm:flex-row gap-3">
                {isAuthenticated ? (
                  <>
                    <Link to="/browse" className="btn-primary group">
                      Browse Sessions
                      <ArrowRight size={18} weight="regular" className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                    </Link>
                    <Link to="/create-session" className="btn-secondary">
                      Create a Session
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/register" className="btn-primary group">
                      Join Free
                    </Link>
                    <Link to="/browse" className="btn-secondary">
                      Browse Sessions
                    </Link>
                  </>
                )}
              </div>

              {/* Trust indicators */}
              <div className="mt-10 flex flex-wrap items-center gap-6 text-sm text-[var(--color-text-subtle)]">
                <div className="flex items-center gap-1.5">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-lime-hover)]"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                  <span>Verified players</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-lime-hover)]"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                  <span>Secure courts</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-[var(--color-lime-hover)]"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                  <span>No commitment</span>
                </div>
              </div>
            </motion.div>

            {/* Right: Visual */}
            <motion.div
              initial={{ opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
              className="relative"
            >
              <div className="relative aspect-[4/3] lg:aspect-[5/4] rounded-[var(--radius-xl)] overflow-hidden bg-[var(--color-bg-muted)]">
                {featuredSessions[0] ? (
                  <img
                    src={`https://picsum.photos/seed/pickleball-session-${featuredSessions[0].id}/800/640`}
                    alt={`Pickleball session: ${featuredSessions[0].session_title}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img
                    src="/pickleball-court.jpg"
                    alt="Pickleball court"
                    className="w-full h-full object-cover"
                  />
                )}
                {/* Floating stat badges */}
                <motion.div
                  className="absolute bottom-6 left-6 bg-[var(--color-bg-elevated)]/95 backdrop-blur-sm border border-[var(--color-border)] rounded-[var(--radius-lg)] p-4 shadow-xl"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-[var(--color-lime-bg)] flex items-center justify-center">
                      <Users size={20} weight="bold" className="text-[var(--color-lime-hover)]" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-[var(--color-text)]">{stats ? formatNumber(stats.total_players) : "—"}</p>
                      <p className="text-xs text-[var(--color-text-muted)]">Active Players</p>
                    </div>
                  </div>
                </motion.div>

                <motion.div
                  className="absolute top-6 right-6 bg-[var(--color-bg-elevated)]/95 backdrop-blur-sm border border-[var(--color-border)] rounded-[var(--radius-lg)] p-4 shadow-xl"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-[var(--color-lime-bg)] flex items-center justify-center">
                      <CalendarPlus size={20} weight="bold" className="text-[var(--color-lime-hover)]" />
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-[var(--color-text)]">{stats ? formatNumber(stats.sessions_this_week) : "—"}</p>
                      <p className="text-xs text-[var(--color-text-muted)]">Games This Week</p>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Subtle decorative element */}
              <div className="absolute -inset-4 bg-gradient-to-br from-[var(--color-lime)]/5 via-transparent to-transparent rounded-[var(--radius-xl)] blur-3xl pointer-events-none" aria-hidden="true" />
            </motion.div>
          </div>
        </div>

        </section>

      {/* Stats Bar */}
      <section className="bg-[var(--color-bg-elevated)] border-y border-[var(--color-border)]" aria-labelledby="stats-heading">
        <div className="container-page py-8 lg:py-12">
          <h2 id="stats-heading" className="sr-only">Platform Statistics</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-8">
            {dynamicStats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="text-center lg:text-left border-r border-[var(--color-border)] lg:border-r last:border-0"
              >
                <p className="text-3xl lg:text-4xl font-bold text-[var(--color-text)] tracking-tight">{stat.value}</p>
                <p className="text-sm text-[var(--color-text-muted)] mt-1">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features - Bento Grid */}
      <section className="section" aria-labelledby="features-heading">
        <div className="container-page">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl mx-auto text-center mb-16 lg:mb-20"
          >
            <h2 id="features-heading" className="mb-4">Everything You Need to Play More</h2>
            <p className="text-lg text-[var(--color-text-muted)]">Three ways PickleMatch helps you get on the court.</p>
          </motion.div>

          <div className="grid lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <motion.article
                key={feature.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: index * 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="group card-hover overflow-hidden"
              >
                <div className="aspect-[4/3] relative overflow-hidden">
                  <img
                    src={feature.image}
                    alt=""
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
                <div className="p-6">
                  <div className="w-11 h-11 rounded-[var(--radius-md)] bg-[var(--color-lime-bg)] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                    <feature.icon size={22} weight="bold" className="text-[var(--color-lime-hover)]" />
                  </div>
                  <h3 className="text-xl font-semibold text-[var(--color-text)] mb-2">{feature.title}</h3>
                  <p className="text-[var(--color-text-muted)] leading-relaxed">{feature.description}</p>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Sessions */}
      {featuredSessions.length > 0 && (
        <section className="section bg-[var(--color-bg-muted)]" aria-labelledby="featured-sessions-heading">
          <div className="container-page">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-12"
            >
              <div>
                <h2 id="featured-sessions-heading" className="mb-2">Upcoming Sessions</h2>
                <p className="text-lg text-[var(--color-text-muted)]">{featuredSessions.length} open games this week</p>
              </div>
              <Link to="/browse" className="btn-secondary">
                View All Sessions
                <ArrowRight size={16} weight="regular" />
              </Link>
            </motion.div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredSessions.map((session, index) => (
                <motion.article
                  key={session.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.5, delay: index * 0.1, ease: [0.16, 1, 0.3, 1] }}
                  className="card-hover p-5"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-full bg-[var(--color-lime-bg)] flex items-center justify-center flex-shrink-0">
                      <CalendarPlus size={18} weight="bold" className="text-[var(--color-lime-hover)]" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-[var(--color-text)] truncate">{session.session_title}</h3>
                      <p className="text-xs text-[var(--color-text-muted)] truncate">{session.venue?.venue_name || "TBD"}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-[var(--color-text-muted)] mb-4">
                    <span className="flex items-center gap-1.5">
                      <Clock size={14} weight="regular" />
                      {formatDate(session.session_date)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin size={14} weight="regular" />
                      {session.venue?.city_or_area || "TBD"}
                    </span>
                    {session.venue && session.max_players && (
                      <span className="flex items-center gap-1.5">
                        <Users size={14} weight="regular" />
                        {session.participants?.filter(p => p.status === "approved").length || 0}/{session.max_players}
                      </span>
                    )}
                  </div>
                  <Link to={`/sessions/${session.id}`} className="btn-secondary w-full justify-center text-sm py-2">
                    View Details
                  </Link>
                </motion.article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Venues */}
      {featuredVenues.length > 0 && (
        <section className="section" aria-labelledby="featured-venues-heading">
          <div className="container-page">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-12"
            >
              <div>
                <h2 id="featured-venues-heading" className="mb-2">Popular Courts</h2>
                <p className="text-lg text-[var(--color-text-muted)]">{featuredVenues.length} verified venues near you</p>
              </div>
              <Link to="/venues" className="btn-secondary">
                View All Courts
                <ArrowRight size={16} weight="regular" />
              </Link>
            </motion.div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredVenues.map((venue, index) => (
                <motion.article
                  key={venue.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.5, delay: index * 0.1, ease: [0.16, 1, 0.3, 1] }}
                  className="card-hover overflow-hidden"
                >
                  <div className="aspect-[4/3] relative overflow-hidden bg-[var(--color-bg-muted)]">
                    <img
                      src={`https://picsum.photos/seed/pickleball-venue-${venue.id}/400/300`}
                      alt={venue.venue_name}
                      className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-5">
                    <h3 className="font-semibold text-[var(--color-text)] mb-1 truncate">{venue.venue_name}</h3>
                    <p className="text-sm text-[var(--color-text-muted)] mb-3 flex items-center gap-1.5">
                      <MapPin size={14} weight="regular" />
                      {venue.city_or_area}
                    </p>
                    <Link to="/venues" className="btn-secondary w-full justify-center text-sm py-2">
                      View Court
                    </Link>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* How It Works */}
      <section className="section bg-[var(--color-bg-muted)]" aria-labelledby="how-heading">
        <div className="container-page">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl mx-auto text-center mb-16 lg:mb-20"
          >
            <h2 id="how-heading" className="mb-4">How It Works</h2>
            <p className="text-lg text-[var(--color-text-muted)]">Three steps to your next game.</p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: "01", title: "Create Your Profile", description: "Add your skill level, preferred times, and location. Takes 60 seconds." },
              { step: "02", title: "Browse or Create", description: "Find open sessions near you or create your own. Filter by level, time, and court type." },
              { step: "03", title: "Show Up & Play", description: "Get matched, show up, and enjoy the game. We handle the logistics." },
            ].map((item, index) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: index * 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="relative text-center md:text-left"
              >
                <div className="mb-4">
                  <span className="text-[var(--color-lime-hover)] font-mono text-lg font-medium">{item.step}</span>
                </div>
                <h3 className="text-xl font-semibold text-[var(--color-text)] mb-2">{item.title}</h3>
                <p className="text-[var(--color-text-muted)]">{item.description}</p>
                {index < 2 && (
                  <div className="absolute hidden md:block top-8 -right-12 w-24 h-px bg-gradient-to-r from-[var(--color-border)] to-transparent" aria-hidden="true" />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="section" aria-labelledby="benefits-heading">
        <div className="container-page">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl mx-auto text-center mb-16 lg:mb-20"
          >
            <h2 id="benefits-heading" className="mb-4">Why Players Choose PickleMatch</h2>
            <p className="text-lg text-[var(--color-text-muted)]">Built for the way you actually play.</p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {benefits.map((benefit, index) => (
              <motion.div
                key={benefit.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: index * 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="card-hover p-6 text-center"
              >
                <div className="w-14 h-14 rounded-[var(--radius-lg)] bg-[var(--color-lime-bg)] flex items-center justify-center mx-auto mb-4">
                  <benefit.icon size={26} weight="bold" className="text-[var(--color-lime-hover)]" />
                </div>
                <h3 className="text-lg font-semibold text-[var(--color-text)] mb-2">{benefit.title}</h3>
                <p className="text-[var(--color-text-muted)] text-sm leading-relaxed">{benefit.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section bg-[var(--color-dark-blue)] text-white" aria-labelledby="cta-heading">
        <div className="container-page">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl mx-auto text-center"
          >
            <h2 id="cta-heading" className="text-white mb-4">Ready to Play?</h2>
            <p className="text-slate-300 text-lg mb-8 max-w-lg mx-auto">
              Join thousands of players who found their match. Free to start, no credit card required.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                to={isAuthenticated ? "/create-session" : "/register"}
                className="btn group bg-[var(--color-lime)] text-[var(--color-dark-blue)] px-8 py-3.5 rounded-[var(--radius-md)] hover:bg-[var(--color-lime-hover)] hover:-translate-y-0.5 focus-visible:ring-[var(--color-lime)]"
              >
                {isAuthenticated ? "Create Your First Session" : "Join PickleMatch Free"}
                <ArrowRight size={18} weight="regular" className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
              <Link to="/browse" className="btn group bg-transparent border border-slate-600 text-slate-200 px-8 py-3.5 rounded-[var(--radius-md)] hover:bg-slate-800 hover:border-slate-500 hover:-translate-y-0.5 focus-visible:ring-white">
                Browse Sessions
              </Link>
            </div>
            </motion.div>
        </div>
      </section>
    </div>
  );
}