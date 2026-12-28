import {
Video,
Shirt,
Trophy,
GraduationCap,
BookOpen,
Laugh,
Music,
Camera,
Mic,
Palette,
} from "lucide-react";

const categories = [
{
icon: Video,
title: "Video Creators",
description:
"Creators who produce videos, reels, tutorials, reactions and entertaining visual content.",
},
{
icon: Shirt,
title: "Fashion & Lifestyle",
description:
"Fashion enthusiasts, beauty creators, lifestyle storytellers and personal brands.",
},
{
icon: Trophy,
title: "Sports Creators",
description:
"Sports commentators, analysts, fans, football enthusiasts and sports content creators.",
},
{
icon: GraduationCap,
title: "Educators & Knowledge Sharers",
description:
"People who teach, explain ideas, share useful knowledge and make learning interesting.",
},
{
icon: BookOpen,
title: "Writers & Storytellers",
description:
"Writers, storytellers, news commentators, opinion writers and people with compelling ideas.",
},
{
icon: Laugh,
title: "Comedy & Entertainment",
description:
"Comedians, entertainers, skit makers and creators who make people laugh.",
},
{
icon: Music,
title: "Music & Performing Arts",
description:
"Musicians, singers, dancers, performers and other creative talents.",
},
{
icon: Camera,
title: "Photography & Visual Arts",
description:
"Photographers, designers, illustrators and visual artists who tell stories through images.",
},
{
icon: Mic,
title: "Public Voices & Commentators",
description:
"People who discuss current affairs, culture, sports, entertainment and important issues.",
},
{
icon: Palette,
title: "Emerging & Independent Creators",
description:
"New creators, independent talents and people looking for a platform to express themselves.",
},
];

export default function CreatorCategories() {
return (
<section className="bg-[#080D19] px-6 py-24 text-white">
<div className="mx-auto max-w-7xl">
<div className="mx-auto mb-16 max-w-3xl text-center">
<span className="inline-block rounded-full border border-blue-400/20 bg-blue-500/10 px-4 py-2 text-xs font-semibold uppercase tracking-widest text-blue-300">
Who can apply?
</span>

      <h2 className="mt-6 text-3xl font-extrabold sm:text-4xl lg:text-5xl">
        There is room for
        <span className="block text-purple-400">
          different kinds of creators.
        </span>
      </h2>

      <p className="mt-6 text-base leading-8 text-gray-400 sm:text-lg">
        Tribe is for people with something to share. You don't need to
        fit into just one category or have millions of followers to
        introduce yourself and apply.
      </p>
    </div>

    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
      {categories.map((category, index) => {
        const Icon = category.icon;

        return (
          <article
            key={category.title}
            className="group rounded-2xl border border-white/10 bg-white/[0.035] p-6 transition duration-300 hover:-translate-y-1 hover:border-purple-400/30 hover:bg-white/[0.06]"
          >
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500/10 text-purple-300 transition group-hover:bg-purple-500/20">
              <Icon size={24} />
            </div>

            <span className="text-xs font-semibold text-gray-600">
              CATEGORY 0{index + 1}
            </span>

            <h3 className="mt-3 text-lg font-bold">
              {category.title}
            </h3>

            <p className="mt-3 text-sm leading-7 text-gray-400">
              {category.description}
            </p>
          </article>
        );
      })}
    </div>

    <div className="mt-12 text-center">
      <p className="text-sm leading-7 text-gray-400">
        Don't see your category?
        <span className="ml-1 font-semibold text-purple-300">
          You can still apply.
        </span>
      </p>

      <p className="mt-2 text-xs text-gray-500">
        We welcome original ideas, diverse talents and creators with
        something meaningful to contribute.
      </p>
    </div>
  </div>
</section>

);
}
