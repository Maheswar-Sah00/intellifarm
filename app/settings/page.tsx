"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { LanguageSettings } from "@/components/settings/LanguageSettings";
import { NotificationSettings } from "@/components/settings/NotificationSettings";
import { AudioSettings } from "@/components/settings/AudioSettings";
import { FarmDefaults } from "@/components/settings/FarmDefaults";
import { Integrations } from "@/components/settings/Integrations";
import { PrivacySettings } from "@/components/settings/PrivacySettings";
import { AccessibilitySettings } from "@/components/settings/AccessibilitySettings";
import { useTranslation } from "@/lib/hooks/use-translation";

export default function SettingsPage() {
  const router = useRouter();
  const { isSignedIn, isLoaded } = useUser();
  const { t } = useTranslation();

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push("/");
      return;
    }
  }, [isSignedIn, isLoaded, router]);

  if (!isLoaded || !isSignedIn) {
    return null;
  }

  return (
    <div className="min-h-screen bg-muted/20">
      <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">{t("settings.title")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t("settings.description")}</p>
        </div>

        <div className="space-y-6">
          <LanguageSettings />
          <NotificationSettings />
          <AudioSettings />
          <FarmDefaults />
          <Integrations />
          <PrivacySettings />
          <AccessibilitySettings />
        </div>
      </div>
    </div>
  );
}
