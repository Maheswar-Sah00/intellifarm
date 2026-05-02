"use client";

import { usePathname } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { OfflineBanner } from "@/components/OfflineBanner";
import { FloatingChatbot } from "@/components/FloatingChatbot";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { UpdatePrompt } from "@/components/pwa/UpdatePrompt";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { useAlertPolling } from "@/lib/hooks/use-alert-polling";

export function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isSignedIn, isLoaded } = useUser();
  const isLandingPage = pathname === "/" && isLoaded && !isSignedIn;
  
  // Dashboard pages (no footer) - hide footer when user is signed in
  const isDashboardPage = isLoaded && isSignedIn && pathname !== "/";

  // Enable automatic alert generation every 5 minutes for demonstration
  // This runs globally when user is signed in
  useAlertPolling(isSignedIn && isLoaded);

  return (
    <div className="flex min-h-screen flex-col">
      <OfflineBanner />
      <UpdatePrompt />
      <Header />
      <main className="flex-1 w-full pb-16 md:pb-0">{children}</main>
      {!isDashboardPage && !isLandingPage && <Footer />}
      {isLoaded && isSignedIn && <FloatingChatbot />}
      {isLoaded && isSignedIn && <MobileBottomNav />}
      <InstallPrompt />
    </div>
  );
}
