"use client";

import { useContext, useState, useEffect } from "react";
import { useNavigation } from "@/utils/useNavigation";
import AppLink from "@/components/AppLink";
import { usePathname } from "next/navigation";
import { useNetwork } from "@/components/networkConnection/NetworkContext";
import { apiRequest } from "@/utils/api";
import { motion } from "framer-motion";
import { useTheme } from "next-themes";
import Image from "next/image";
import { useAccountSwitcher } from "@/components/AccountSwitcherContext";
import { useInviteSheet } from "@/components/invite/InviteContext";

import {
  LayoutDashboard,
  Settings,
  Moon,
  Sun,
  Laptop,
  X,
  Share2,
  Users,
  Search,
  Plus,
  Repeat,
  Handshake,
  ChevronDown,
  Bookmark,
  Trophy,
  Mail,
  Crown,
  Store,
  Sparkles,
  Target,
} from "lucide-react";

import { tribe2 } from "@/assets";
import { logout } from "@/utils/auth";
import { UserContext } from "@/components/UserContext";

interface SidebarProps {
  closeMenu: () => void;
}

export default function Sidebar({ closeMenu }: SidebarProps) {
  const {
    isOnline,
    latency,
  } = useNetwork();

  const { openSwitcher } = useAccountSwitcher();
  const { push } = useNavigation();
  const pathname = usePathname();

  const isActive = (path: string) =>
    pathname === path || pathname.startsWith(`${path}/`);

  const { theme, setTheme } = useTheme();
  const { showInvite } = useInviteSheet();

  const context = useContext(UserContext);

  const [inviteCount, setInviteCount] = useState(0);
  const [invites, setInvites] = useState<any[]>([]);

  const [tribes, setTribes] = useState<any[]>([]);
  const [tribeOpen, setTribeOpen] = useState(false);

  const [hasPremium, setHasPremium] = useState(false);

  useEffect(() => {
    const loadPremiumStatus = async () => {
      try {
        const data = await apiRequest(
          "api/wallets/premium/subscription/"
        );

        setHasPremium(data?.has_premium === true);
      } catch (error) {
        console.error(
          "Failed to load premium subscription status:",
          error
        );

        setHasPremium(false);
      }
    };

    loadPremiumStatus();
  }, []);

  useEffect(() => {
    const loadTribes = async () => {
      try {
        const data = await apiRequest("api/tribes/");
        setTribes(data.results ?? data);
      } catch (error) {
        console.error("Failed to load tribes:", error);
      }
    };

    loadTribes();
  }, []);

  useEffect(() => {
    const loadInvites = async () => {
      try {
        const data = await apiRequest(
          "api/communities/invites/"
        );

        const list = Array.isArray(data)
          ? data
          : (data.results ?? []);

        setInvites(list);
        setInviteCount(list.length);
      } catch (error) {
        console.error("Failed to load invitations:", error);
      }
    };

    loadInvites();
  }, []);

  if (!context) return null;

  const { user } = context;

  const links = [
    {
      name: "Dashboard",
      path: "/main/dashboard",
      icon: LayoutDashboard,
    },
  ];

  const navItem =
    "flex items-center gap-3 px-4 py-3 rounded-lg transition cursor-pointer hover:bg-gray-200 dark:hover:bg-zinc-800";

  return (
    <aside className="flex h-screen flex-col text-gray-900 dark:text-gray-100">
      {/* Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200 p-4 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <div className="h-14 w-14 overflow-hidden rounded-full">
            <Image src={tribe2} alt="logo" />
          </div>

          <span className="font-bold">
            {user?.username}
          </span>
        </div>

        <button onClick={closeMenu}>
          <X size={20} />
        </button>
      </div>

      {/* Connection Status */}
      {!isOnline ? (
        <div className="mx-4 mb-2 mt-4 rounded-lg bg-red-400 px-3 py-2 text-sm text-white dark:bg-red-900/20">
          ⚫ Offline
        </div>
      ) : (
        <div className="mx-4 mb-2 mt-4 rounded-lg bg-green-50 px-3 py-2 text-sm dark:bg-green-900/20">
          🟢 Online {Math.round(latency ?? 0)} ms
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 space-y-6 overflow-y-auto p-4">
        <ul className="space-y-2">
          {/* Search */}
          <AppLink
            prefetch={false}
            onClick={closeMenu}
            className={`${navItem} ${
              isActive("/main/search")
                ? "bg-indigo-600 text-white"
                : ""
            }`}
            href="/main/search"
          >
            <Search size={20} />
            <span>Search</span>
          </AppLink>

          {/* Bookmarks */}
          <AppLink
            prefetch={false}
            onClick={closeMenu}
            className={`${navItem} ${
              isActive("/main/bookmarks")
                ? "bg-indigo-600 text-white"
                : ""
            }`}
            href="/main/bookmarks"
          >
            <Bookmark size={20} />
            <span>Bookmarks</span>
          </AppLink>

          {/* Switch Account */}
          <li className="flex items-center justify-between rounded-lg px-4 py-3 hover:bg-gray-200 dark:hover:bg-zinc-800">
            <AppLink
              className="flex flex-1 cursor-pointer items-center gap-3"
              prefetch={false}
              onClick={closeMenu}
              href="/main/switch-account"
            >
              <Repeat size={20} />
              <span>Switch Account</span>
            </AppLink>

            <button
              onClick={(e) => {
                e.stopPropagation();
                closeMenu();
                openSwitcher();
              }}
              className="rounded-full p-2 hover:bg-gray-300 dark:hover:bg-zinc-700"
            >
              <ChevronDown size={18} />
            </button>
          </li>

          {links.map(({ name, path, icon: Icon }) => (
            <AppLink
              key={name}
              href={path}
              prefetch={false}
              onClick={closeMenu}
              className={`relative ${navItem} ${
                isActive(path)
                  ? "bg-indigo-600 text-white"
                  : ""
              }`}
            >
              {isActive(path) && (
                <motion.div
                  layoutId="sidebar-active-line"
                  className="absolute bottom-2 left-0 top-2 w-1 rounded-full bg-white"
                  transition={{
                    type: "spring",
                    stiffness: 500,
                    damping: 35,
                  }}
                />
              )}

              <Icon size={20} />
              <span>{name}</span>
            </AppLink>
          ))}

          {/* Premium */}
          <AppLink
            href="/main/premium/tribe"
            prefetch={false}
            onClick={closeMenu}
            className={`${navItem} ${
              isActive("/main/premium") &&
              !isActive("/main/premium/creator")
                ? "bg-indigo-600 text-white"
                : ""
            }`}
          >
            <Crown size={20} />
            <span>Premium</span>
          </AppLink>

          {/* Creator Premium */}
          {hasPremium && (
            <AppLink
              href="/main/premium/creator"
              prefetch={false}
              onClick={closeMenu}
              className={`${navItem} ${
                isActive("/main/premium/creator")
                  ? "bg-indigo-600 text-white"
                  : ""
              }`}
            >
              <Sparkles size={20} />
              <span>Creator Premium</span>
            </AppLink>
          )}

          {/* Market */}
          <AppLink
            href="/main/premium/market"
            prefetch={false}
            onClick={closeMenu}
            className={`${navItem} ${
              isActive("/main/premium/market")
                ? "bg-indigo-600 text-white"
                : ""
            }`}
          >
            <Store size={20} />
            <span>Market</span>
          </AppLink>

          {/* Settings */}
          <AppLink
            href="/main/settings"
            prefetch={false}
            onClick={closeMenu}
            className={`${navItem} ${
              isActive("/main/settings")
                ? "bg-indigo-600 text-white"
                : ""
            }`}
          >
            <Settings size={20} />
            <span>Settings</span>
          </AppLink>

          {/* Live Sports */}
          <AppLink
            href="/sports"
            prefetch={false}
            onClick={closeMenu}
            className={`${navItem} ${
              isActive("/sports")
                ? "bg-indigo-600 text-white"
                : ""
            }`}
          >
            <Trophy size={20} />
            <span>Live Sports</span>
          </AppLink>
  
          {/* Challenges */}
          <AppLink
            href="/challenges"
            prefetch={false}
            onClick={closeMenu}
            className={`${navItem} ${
              isActive("/challenges")
                ? "bg-indigo-600 text-white"
                : ""
            }`}
          >
            <Target size={20} />
            <span>Challenges</span>
          </AppLink>

          {/* Tribe Dropdown */}
          <li
            className={`${navItem} ${
              pathname.startsWith("/main/tribe/")
                ? "bg-indigo-600 text-white"
                : ""
            }`}
            onClick={() => setTribeOpen(!tribeOpen)}
          >
            <Users size={20} />
            Tribe
          </li>

          {tribeOpen && (
            <ul className="ml-6 max-h-64 space-y-1 overflow-y-auto">
              <li className="rounded-lg px-4 py-2 hover:bg-gray-200 dark:hover:bg-zinc-800">
                <AppLink
                  className="flex"
                  href="/main/tribe_request"
                  prefetch={false}
                  onClick={closeMenu}
                >
                  <Plus className="mr-1" />
                  Request a Tribe
                </AppLink>
              </li>

              <hr className="my-2 border-gray-300 dark:border-zinc-700" />

              {tribes.map((tribe) => (
                <li
                  key={tribe.id}
                  onClick={() => {
                    closeMenu();
                    push(`/main/tribe/${tribe.id}`);
                  }}
                  className="cursor-pointer rounded-lg px-4 py-2 hover:bg-gray-200 dark:hover:bg-zinc-800"
                >
                  {tribe.name}
                </li>
              ))}
            </ul>
          )}

          {/* Connections */}
          <AppLink
            prefetch={false}
            className={`${navItem} ${
              isActive("/main/requests")
                ? "bg-indigo-600 text-white"
                : ""
            }`}
            onClick={closeMenu}
            href="/main/requests"
          >
            <Handshake size={20} />
            <span>Connections</span>
          </AppLink>

          {/* Invitations */}
          <AppLink
            className={`${navItem} relative ${
              isActive("/main/invitation")
                ? "bg-indigo-600 text-white"
                : ""
            }`}
            prefetch={false}
            onClick={closeMenu}
            href="/main/invitation"
          >
            <Mail size={20} />
            <span>Invitations</span>

            {inviteCount > 0 && (
              <span className="absolute left-2 top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] text-white">
                {inviteCount > 9 ? "9+" : inviteCount}
              </span>
            )}
          </AppLink>

          {/* Referrals */}
          <AppLink
            href="/main/referrals"
            prefetch={false}
            onClick={closeMenu}
            className={`${navItem} ${
              isActive("/main/referrals")
                ? "bg-indigo-600 text-white"
                : ""
            }`}
          >
            <Users size={20} />
            <span>Referrals</span>
          </AppLink>

          {/* Invite Friends */}
          <button
            onClick={() => {
              closeMenu();
              showInvite();
            }}
            className={navItem}
          >
            <Share2 size={20} />
            <span>Invite Friends</span>
          </button>
        </ul>

        {/* Appearance */}
        <div className="space-y-2 border-t border-gray-200 pb-14 pt-6 dark:border-gray-800">
          <p className="px-2 text-xs uppercase opacity-60">
            Appearance
          </p>

          <button
            onClick={() => setTheme("system")}
            className={`flex items-center gap-3 rounded-lg px-4 py-2 hover:bg-gray-200 dark:hover:bg-zinc-800 ${
              theme === "system"
                ? "bg-gray-200 dark:bg-zinc-800"
                : ""
            }`}
          >
            <Laptop size={18} />
            System
          </button>

          <button
            onClick={() => setTheme("light")}
            className={`flex items-center gap-3 rounded-lg px-4 py-2 hover:bg-gray-200 dark:hover:bg-zinc-800 ${
              theme === "light"
                ? "bg-gray-200 dark:bg-zinc-800"
                : ""
            }`}
          >
            <Sun size={18} />
            Light
          </button>

          <button
            onClick={() => setTheme("dark")}
            className={`flex items-center gap-3 rounded-lg px-4 py-2 hover:bg-gray-200 dark:hover:bg-zinc-800 ${
              theme === "dark"
                ? "bg-gray-200 dark:bg-zinc-800"
                : ""
            }`}
          >
            <Moon size={18} />
            Dark
          </button>

          <button
            onClick={() => {
              closeMenu();
              logout();
            }}
            className="rounded-lg px-4 py-2 text-left text-red-400 hover:bg-red-900/30"
          >
            Logout
          </button>
        </div>
      </nav>
    </aside>
  );
}