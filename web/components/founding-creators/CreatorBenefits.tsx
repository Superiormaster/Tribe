import {
Award,
Rocket,
Megaphone,
Handshake,
Lightbulb,
Users,
Star,
TrendingUp,
} from "lucide-react";

const benefits = [
{
icon: Award,
title: "Founding Creator Recognition",
description:
"Be recognised as part of the first generation of creators who joined Tribe during its early development and growth.",
},
{
icon: Rocket,
title: "Get an Early Start",
description:
"Explore Tribe before its wider public launch and begin building your presence while the platform is still growing.",
},
{
icon: Megaphone,
title: "Opportunities for Visibility",
description:
"Eligible creators may be considered for selected platform features, promotional activities and creator spotlights.",
},
{
icon: Handshake,
title: "Creator Collaborations",
description:
"Connect with other creators, exchange ideas and explore opportunities to work together on Tribe.",
},
{
icon: Lightbulb,
title: "Help Shape Tribe",
description:
"Share feedback, suggest improvements and contribute ideas that can help improve the experience for creators.",
},
{
icon: Users,
title: "Join the First Creator Network",
description:
"Become part of an early network of creators across different interests, talents and content categories.",
},
{
icon: Star,
title: "Creator Opportunities",
description:
"Become eligible for future creator initiatives and opportunities that Tribe may introduce as the platform develops.",
},
{
icon: TrendingUp,
title: "Build Alongside the Platform",
description:
"Develop your content presence and learn how to use Tribe's growing range of social and creative features.",
},
];

export default function CreatorBenefits() {
return (
<section className="bg-[#0B1120] px-6 py-24 text-white">
<div className="mx-auto max-w-7xl">
<div className="mx-auto mb-16 max-w-3xl text-center">
<span className="inline-block rounded-full border border-purple-400/20 bg-purple-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-purple-300">
Why become a Founding Creator?
</span>

      <h2 className="mt-6 text-3xl font-extrabold sm:text-4xl lg:text-5xl">
        Don't just join a platform.
        <span className="mt-2 block text-purple-400">
          Help build its beginning.
        </span>
      </h2>

      <p className="mt-6 text-base leading-8 text-gray-400 sm:text-lg">
        Founding Creators have an opportunity to experience Tribe early,
        establish their presence and contribute to the platform's
        development alongside other creators.
      </p>
    </div>

    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {benefits.map((benefit, index) => {
        const Icon = benefit.icon;

        return (
          <article
            key={benefit.title}
            className="group rounded-2xl border border-white/10 bg-white/[0.035] p-6 transition duration-300 hover:-translate-y-1 hover:border-purple-400/30 hover:bg-white/[0.06]"
          >
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500/10 text-purple-300 transition group-hover:bg-purple-500/20">
              <Icon size={24} />
            </div>

            <span className="text-xs font-semibold text-gray-600">
              BENEFIT 0{index + 1}
            </span>

            <h3 className="mt-3 text-lg font-bold">
              {benefit.title}
            </h3>

            <p className="mt-3 text-sm leading-7 text-gray-400">
              {benefit.description}
            </p>
          </article>
        );
      })}
    </div>

    <div className="mt-14 rounded-2xl border border-purple-400/20 bg-purple-500/[0.06] p-6 sm:p-8">
      <h3 className="text-lg font-bold text-purple-200">
        A transparent note about creator benefits
      </h3>

      <p className="mt-3 text-sm leading-7 text-gray-400">
        Founding Creator recognition does not automatically guarantee
        payment, sponsorships, increased followers, promotional placement
        or monetisation. Specific opportunities will depend on programme
        availability, eligibility and applicable terms. Our goal is to
        create meaningful opportunities as Tribe develops.
      </p>
    </div>
  </div>
</section>

);
}
