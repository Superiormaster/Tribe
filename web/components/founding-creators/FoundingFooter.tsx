import AppLink from "@/components/AppLink";
import {
ArrowUpRight,
ShieldCheck,
} from "lucide-react";

const companyLinks = [
{ label: "About Tribe", href: "/about" },
{ label: "Explore Tribe", href: "/" },
{ label: "Founding Creators", href: "/founding-creators" },
];

const legalLinks = [
{ label: "Privacy Policy", href: "/privacy-policy" },
{ label: "Terms of Service", href: "/terms" },
{ label: "Community Guidelines", href: "https://superiormasterintl.tribe-app.app/guidelines" },
{ label: "Tribe Safety", href: "https://superiormasterintl.tribe-app.app/tribe-safety" },
{ label: "Delete Account", href: "https://superiormasterintl.tribe-app.app/delete-account" },
];

export default function FoundingFooter() {
return (
<footer className="border-t border-white/10 bg-[#070B14] px-6 pb-8 pt-16 text-white">
<div className="mx-auto max-w-7xl">
<div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
{/* Brand */}
<div className="lg:col-span-2">
<AppLink
href="/founding-creators"
className="inline-flex items-center gap-2 text-2xl font-extrabold tracking-tight"
>
Tribe<span className="text-purple-400">.</span>
</AppLink>

        <p className="mt-2 text-sm font-medium text-purple-300">
          Find Your Tribe.
        </p>

        <p className="mt-5 max-w-md text-sm leading-7 text-gray-400">
          A space for creators, conversations, entertainment, sports
          and shared experiences. Discover your interests, express
          yourself and connect with people on Tribe.
        </p>

        <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-green-400/20 bg-green-500/5 px-3 py-2 text-xs text-gray-400">
          <ShieldCheck size={15} className="text-green-400" />
          An initiative by Superior Master Int’l
        </div>
      </div>

      {/* Tribe links */}
      <div>
        <h3 className="text-sm font-bold uppercase tracking-widest text-gray-200">
          Tribe
        </h3>

        <ul className="mt-6 space-y-4">
          {companyLinks.map((link) => (
            <li key={link.href}>
              <AppLink
                href={link.href}
                className="inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-purple-300"
              >
                {link.label}
                <ArrowUpRight size={13} />
              </AppLink>
            </li>
          ))}
        </ul>
      </div>

      {/* Legal links */}
      <div>
        <h3 className="text-sm font-bold uppercase tracking-widest text-gray-200">
          Information
        </h3>

        <ul className="mt-6 space-y-4">
          {legalLinks.map((link) => (
            <li key={link.href}>
              <AppLink
                href={link.href}
                className="text-sm text-gray-400 transition hover:text-purple-300"
              >
                {link.label}
              </AppLink>
            </li>
          ))}
        </ul>
      </div>
    </div>

    {/* Bottom bar */}
    <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-7 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs leading-6 text-gray-500">
        © {new Date().getFullYear()} Superior Master Int’l. All rights
        reserved.
      </p>

      <p className="text-xs text-gray-500">
        Tribe — Find Your Tribe.
      </p>
    </div>
  </div>
</footer>

);
}
