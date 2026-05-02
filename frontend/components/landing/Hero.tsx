"use client";

import { Button } from "@/components/ui/button";
import { SignUpButton } from "@clerk/nextjs";
import { ArrowRight, TrendingUp, Droplets, AlertCircle, BarChart3 } from "lucide-react";
import { useTranslation } from "@/lib/hooks/use-translation";

export function Hero() {
  const { t } = useTranslation();

  return (
    <>
      <section className="relative overflow-hidden min-h-[90vh] flex items-center">
        {/* Background Image */}
        <div className="absolute inset-0">
          <div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{
              backgroundImage: "url('/wheat-field-hero.jpg')",
              backgroundSize: "cover",
              backgroundPosition: "center"
            }}
          />
          {/* Overlay for text readability */}
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/95 to-background/80 lg:from-background lg:via-background/90 lg:to-transparent" />
          <div className="absolute inset-0 bg-primary/5" />
        </div>
        
        <div className="container relative mx-auto px-4 sm:px-6 lg:px-8 z-10">
          <div className="mx-auto max-w-7xl py-16 sm:py-24 lg:py-32">
            <div className="grid gap-12 lg:grid-cols-2 lg:gap-20 items-center">
              <div className="text-center lg:text-left relative z-10">
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm font-medium text-primary">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75"></span>
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-primary"></span>
                  </span>
                  {t("landing.noHardwareRequired")}
                </div>
                <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-primary">
                  {t("landing.futureOfFarming")}
                </p>
                <h1 className="mb-6 font-serif text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                  <span className="block text-primary">{t("landing.maximizeYields")}</span>
                  <span className="block">{t("landing.withoutSensors")}</span>
                </h1>
                <p className="mx-auto mb-10 max-w-xl text-lg leading-relaxed text-muted-foreground lg:mx-0 sm:text-xl">
                  {t("landing.heroSubheadline")}
                </p>
                <div className="flex flex-col items-center justify-center gap-4 sm:flex-row lg:justify-start">
                  <SignUpButton mode="modal">
                  <Button 
                    size="lg" 
                    className="group h-14 min-w-[220px] bg-primary px-8 text-lg font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:bg-primary/90 hover:shadow-xl hover:shadow-primary/40 hover:scale-105"
                  >
                    {t("landing.primaryCTA")}
                    <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </Button>
                  </SignUpButton>
                  <Button 
                    size="lg" 
                    variant="outline" 
                    className="h-14 min-w-[220px] border-2 border-primary/30 bg-transparent text-lg font-semibold text-primary backdrop-blur-sm transition-all hover:border-primary hover:bg-primary/5 hover:scale-105"
                    onClick={() => {
                      const howItWorksSection = document.getElementById('how-it-works');
                      if (howItWorksSection) {
                        howItWorksSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }
                    }}
                  >
                    {t("landing.secondaryCTA")}
                  </Button>
                </div>
                <div className="mt-12 flex flex-wrap items-center justify-center gap-8 text-sm text-muted-foreground lg:justify-start">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                    <span>{t("landing.monitoring247")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                    <span>{t("landing.aiPoweredInsights")}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                    <span>{t("landing.zeroHardware")}</span>
                  </div>
                </div>
              </div>
              <div className="relative hidden lg:block">
                <div className="relative overflow-hidden rounded-3xl border-2 border-white/30 shadow-2xl backdrop-blur-sm bg-white/10">
                  <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-primary/30 via-primary/20 to-transparent opacity-60 blur-2xl" />
                  {/* Wheat field image as background for the mockup */}
                  <div 
                    className="absolute inset-0 bg-cover bg-center opacity-40"
                    style={{
                      backgroundImage: "url('/wheat-field-hero.jpg')",
                      backgroundSize: "cover",
                      backgroundPosition: "center"
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-primary/10 to-primary/5" />
                  <div className="relative aspect-[4/3] p-6">
                    <div className="relative h-full flex flex-col">
                      <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="h-3 w-3 rounded-full bg-red-500" />
                          <div className="h-3 w-3 rounded-full bg-yellow-500" />
                          <div className="h-3 w-3 rounded-full bg-primary" />
                        </div>
                        <p className="text-xs font-semibold text-foreground/80">{t("landing.farmDashboard")}</p>
                      </div>
                      <div className="flex-1 rounded-xl border-2 border-white/40 bg-white/95 backdrop-blur-md p-5 shadow-lg space-y-4">
                        {/* Header */}
                        <div className="flex items-center justify-between border-b border-primary/10 pb-2">
                          <h3 className="text-sm font-bold text-foreground">{t("landing.wheatFieldExample")}</h3>
                          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10">
                            <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                            <span className="text-xs font-semibold text-primary">{t("landing.live")}</span>
                          </div>
                        </div>
                        
                        {/* Stats Grid */}
                        <div className="grid grid-cols-2 gap-3">
                          <div className="rounded-lg bg-gradient-to-br from-primary/20 to-primary/10 p-3 border border-primary/20">
                            <div className="flex items-center gap-2 mb-1">
                              <BarChart3 className="h-3.5 w-3.5 text-primary" />
                              <span className="text-xs text-muted-foreground">{t("landing.healthScore")}</span>
                            </div>
                            <p className="text-2xl font-bold text-primary">87</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{t("landing.healthScoreIncrease")}</p>
                          </div>
                          <div className="rounded-lg bg-gradient-to-br from-primary/15 to-primary/5 p-3 border border-primary/20">
                            <div className="flex items-center gap-2 mb-1">
                              <AlertCircle className="h-3.5 w-3.5 text-primary" />
                              <span className="text-xs text-muted-foreground">{t("landing.activeAlerts")}</span>
                            </div>
                            <p className="text-2xl font-bold text-primary">3</p>
                            <p className="text-xs text-muted-foreground mt-0.5">{t("landing.criticalAlerts")}</p>
                          </div>
                        </div>
                        
                        {/* Metrics Row */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Droplets className="h-4 w-4 text-primary/60" />
                                  <span className="text-xs font-medium text-foreground">{t("landing.soilMoisture")}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-primary">68%</span>
                              <TrendingUp className="h-3 w-3 text-primary" />
                            </div>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-primary/10 overflow-hidden">
                            <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-primary to-primary/80" />
                          </div>
                        </div>
                        
                        {/* Quick Alert */}
                        <div className="rounded-lg bg-primary/5 border border-primary/20 p-2.5">
                              <p className="text-xs font-semibold text-foreground mb-1">{t("landing.irrigationRecommended")}</p>
                              <p className="text-xs text-muted-foreground">{t("landing.irrigationRecommendedDesc")}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
