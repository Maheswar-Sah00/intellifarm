"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useTranslation } from "@/lib/hooks/use-translation";

export default function OnboardingPage() {
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <div className="container flex min-h-screen items-center justify-center py-16">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl">{t("common.welcome")} {t("landing.title")}</CardTitle>
          <CardDescription className="text-base">
            {t("landing.subtitle")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="rounded-full bg-primary/10 p-2">
                <span className="text-2xl">📡</span>
              </div>
              <div>
                <h3 className="font-semibold">{t("landing.satelliteMonitoring")}</h3>
                <p className="text-sm text-muted-foreground">
                  Track your farm health using satellite imagery
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="rounded-full bg-primary/10 p-2">
                <span className="text-2xl">📱</span>
              </div>
              <div>
                <h3 className="font-semibold">{t("landing.aiImageAnalysis")}</h3>
                <p className="text-sm text-muted-foreground">
                  {t("landing.aiDescription")}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <div className="rounded-full bg-primary/10 p-2">
                <span className="text-2xl">🔔</span>
              </div>
              <div>
                <h3 className="font-semibold">{t("landing.smartAlerts")}</h3>
                <p className="text-sm text-muted-foreground">
                  {t("landing.alertsDescription")}
                </p>
              </div>
            </div>
          </div>
          <Button
            className="w-full"
            size="lg"
            onClick={() => router.push("/onboarding/add-farm")}
          >
            Let's add your first farm
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
