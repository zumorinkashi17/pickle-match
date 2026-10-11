import { Link } from "react-router-dom";
import { TwitterLogo, InstagramLogo, FacebookLogo, GithubLogo } from "@phosphor-icons/react";

export function Footer() {
  return (
    <footer className="bg-[var(--color-bg-muted)] border-t border-[var(--color-border)]">
      <div className="container-page py-12 lg:py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 lg:gap-12">
          <div className="col-span-2 md:col-span-1 lg:col-span-2">
            <Link to="/" className="flex items-center gap-2 font-display font-semibold text-xl text-[var(--color-text)] mb-4" aria-label="PickleMatch Home">
              <img src="/logo.png" alt="PickleMatch" className="h-8 w-auto" />
              <span>PickleMatch</span>
            </Link>
            <p className="text-[var(--color-text-muted)] text-sm leading-relaxed max-w-xs">
              Connect with pickleball players in your area. Find games, join sessions, and build your pickleball community.
            </p>
            <div className="flex items-center gap-4 mt-6">
              <a href="#" className="text-[var(--color-text-subtle)] hover:text-[var(--color-lime-hover)] transition-colors" aria-label="Twitter">
                <TwitterLogo size={20} weight="regular" />
              </a>
              <a href="#" className="text-[var(--color-text-subtle)] hover:text-[var(--color-lime-hover)] transition-colors" aria-label="Instagram">
                <InstagramLogo size={20} weight="regular" />
              </a>
              <a href="#" className="text-[var(--color-text-subtle)] hover:text-[var(--color-lime-hover)] transition-colors" aria-label="Facebook">
                <FacebookLogo size={20} weight="regular" />
              </a>
              <a href="#" className="text-[var(--color-text-subtle)] hover:text-[var(--color-lime-hover)] transition-colors" aria-label="GitHub">
                <GithubLogo size={20} weight="regular" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-semibold text-[var(--color-text)] mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/browse" className="text-[var(--color-text-muted)] hover:text-[var(--color-lime-hover)] transition-colors">Find a Game</Link></li>
              <li><Link to="/venues" className="text-[var(--color-text-muted)] hover:text-[var(--color-lime-hover)] transition-colors">Venues</Link></li>
              <li><Link to="/login" className="text-[var(--color-text-muted)] hover:text-[var(--color-lime-hover)] transition-colors">Login</Link></li>
              <li><Link to="/register" className="text-[var(--color-text-muted)] hover:text-[var(--color-lime-hover)] transition-colors">Sign Up</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-[var(--color-text)] mb-4">Support</h3>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="text-[var(--color-text-muted)] hover:text-[var(--color-lime-hover)] transition-colors">Help Center</a></li>
              <li><a href="#" className="text-[var(--color-text-muted)] hover:text-[var(--color-lime-hover)] transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="text-[var(--color-text-muted)] hover:text-[var(--color-lime-hover)] transition-colors">Terms of Service</a></li>
              <li><a href="#" className="text-[var(--color-text-muted)] hover:text-[var(--color-lime-hover)] transition-colors">Contact Us</a></li>
            </ul>
          </div>
        </div>

        <hr className="my-10 border-[var(--color-border)]" />

        <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-[var(--color-text-subtle)]">
          <p>&copy; {new Date().getFullYear()} PickleMatch. All rights reserved.</p>
          <p className="text-balance">Designed for pickleball players, by Yuann.</p>
        </div>
      </div>
    </footer>
  );
}