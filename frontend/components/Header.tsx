"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe, Menu, User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LanguageSelector } from "./LanguageSelector";
import { Navigation } from "./Navigation";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUser, SignInButton, SignOutButton } from "@clerk/nextjs";
import { useTranslation } from "@/lib/hooks/use-translation";

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { isSignedIn, isLoaded } = useUser();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { t } = useTranslation();

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 safe-area-inset-top">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4">
          <Link href={isSignedIn ? "/farms" : "/"} className="flex items-center space-x-2 min-h-[44px]">
            <span className="text-xl sm:text-2xl font-bold text-primary">{t("landing.title")}</span>
          </Link>
          {isLoaded && isSignedIn && <Navigation className="hidden md:flex" />}
        </div>

        <div className="flex items-center gap-2">
          <LanguageSelector />
          {isLoaded && isSignedIn ? (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" asChild className="min-h-[44px] min-w-[44px]">
                <Link href="/settings">
                  <User className="h-5 w-5" />
                  <span className="sr-only">{t("settings.title")}</span>
                </Link>
              </Button>
              <SignOutButton>
                <Button variant="ghost" size="icon" title="Logout" className="min-h-[44px] min-w-[44px]">
                <LogOut className="h-5 w-5" />
                <span className="sr-only">Logout</span>
              </Button>
              </SignOutButton>
            </div>
          ) : isLoaded && !isSignedIn ? (
            <SignInButton mode="modal">
              <Button variant="default" className="min-h-[44px]">
                {t("common.login")}
            </Button>
            </SignInButton>
          ) : null}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden min-h-[44px] min-w-[44px]"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
            aria-expanded={mobileMenuOpen}
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </div>
      {mobileMenuOpen && isLoaded && isSignedIn && (
        <div className="border-t md:hidden animate-slide-up bg-background">
          <Navigation className="flex flex-col p-4 gap-2" />
        </div>
      )}
    </header>
  );
}
