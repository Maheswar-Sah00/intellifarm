"use client";

import { Map, Cpu, Bell, MapPin, Layers, Activity, TrendingUp, Droplets, AlertTriangle, CheckCircle2 } from "lucide-react";
import { useTranslation } from "@/lib/hooks/use-translation";

export function HowItWorks() {
  const { t } = useTranslation();

  const steps = [
    {
      icon: Map,
      step: 1,
      title: t("landing.howItWorksStep1Title"),
      description: t("landing.howItWorksStep1Description"),
      visual: "left",
    },
    {
      icon: Cpu,
      step: 2,
      title: t("landing.howItWorksStep2Title"),
      description: t("landing.howItWorksStep2Description"),
      visual: "right",
    },
    {
      icon: Bell,
      step: 3,
      title: t("landing.howItWorksStep3Title"),
      description: t("landing.howItWorksStep3Description"),
      visual: "left",
    },
  ];

  return (
    <section id="how-it-works" className="bg-muted/30 py-20 sm:py-28">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center mb-16">
          <h2 className="mb-4 font-serif text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            {t("landing.howItWorks")}
          </h2>
          <p className="text-lg leading-relaxed text-muted-foreground">
            {t("landing.howItWorksSubtitle")}
          </p>
        </div>
        <div className="mx-auto max-w-6xl space-y-16 lg:space-y-24">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isEven = index % 2 === 1;
            return (
              <div
                key={index}
                className={`grid gap-8 lg:grid-cols-2 lg:gap-12 items-center ${
                  isEven ? "lg:grid-flow-dense" : ""
                }`}
              >
                <div className={`${isEven ? "lg:col-start-2" : ""}`}>
                  <div className="mb-6 flex items-center gap-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/80 text-2xl font-bold text-white shadow-lg shadow-primary/30">
                      {step.step}
                    </div>
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-6 w-6" />
                    </div>
                  </div>
                  <h3 className="mb-4 font-serif text-3xl font-bold text-foreground sm:text-4xl">
                    {step.title}
                  </h3>
                  <p className="text-lg leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
                <div className={`${isEven ? "lg:col-start-1 lg:row-start-1" : ""}`}>
                  <div className="relative overflow-hidden rounded-2xl border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-background p-6 shadow-xl">
                    <div 
                      className="absolute inset-0 bg-cover bg-center opacity-20"
                      style={{
                        backgroundImage: "url('/wheat-field-hero.jpg')",
                        backgroundSize: "cover",
                        backgroundPosition: "center"
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-primary/10 to-primary/20" />
                    <div className="relative aspect-video rounded-lg border-2 border-primary/30 bg-white/90 backdrop-blur-sm p-4 shadow-inner">
                      {step.step === 1 && (
                        <div className="h-full flex flex-col">
                          <div className="mb-2 flex items-center gap-2">
                            <MapPin className="h-3 w-3 text-primary" />
                            <span className="text-xs font-semibold text-foreground">{t("landing.farmBoundary")}</span>
                          </div>
                          <div className="flex-1 relative bg-gradient-to-br from-green-100 to-green-50 rounded border border-primary/20 overflow-hidden">
                            {/* Map grid */}
                            <div className="absolute inset-0 bg-grid-pattern opacity-20" />
                            {/* Farm boundary polygon */}
                            <svg className="absolute inset-0 w-full h-full" viewBox="0 0 200 150">
                              <polygon
                                points="50,30 150,40 160,100 80,120 40,80"
                                fill="rgba(34, 197, 94, 0.2)"
                                stroke="rgb(34, 197, 94)"
                                strokeWidth="2"
                                strokeDasharray="5,5"
                              />
                              <circle cx="50" cy="30" r="3" fill="rgb(34, 197, 94)" />
                              <circle cx="150" cy="40" r="3" fill="rgb(34, 197, 94)" />
                              <circle cx="160" cy="100" r="3" fill="rgb(34, 197, 94)" />
                              <circle cx="80" cy="120" r="3" fill="rgb(34, 197, 94)" />
                              <circle cx="40" cy="80" r="3" fill="rgb(34, 197, 94)" />
                            </svg>
                            <div className="absolute bottom-2 left-2 right-2 bg-white/80 rounded px-2 py-1 text-xs">
                              <span className="text-primary font-semibold">{t("landing.hectaresExample")}</span> • {t("landing.locationDetected")}
                            </div>
                          </div>
                        </div>
                      )}
                      {step.step === 2 && (
                        <div className="h-full flex flex-col space-y-3">
                          <div className="flex items-center gap-2">
                            <Activity className="h-3 w-3 text-primary" />
                            <span className="text-xs font-semibold text-foreground">{t("landing.digitalTwinAnalysis")}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 flex-1">
                            <div className="rounded-lg bg-gradient-to-br from-primary/20 to-primary/10 p-2 border border-primary/20">
                              <div className="flex items-center gap-1 mb-1">
                                <Layers className="h-3 w-3 text-primary" />
                                <span className="text-[10px] text-muted-foreground">{t("landing.ndvi")}</span>
                              </div>
                              <div className="h-8 rounded bg-gradient-to-r from-yellow-400 via-green-500 to-green-600 mb-1" />
                              <p className="text-xs font-bold text-primary">0.72</p>
                            </div>
                            <div className="rounded-lg bg-gradient-to-br from-primary/15 to-primary/5 p-2 border border-primary/20">
                              <div className="flex items-center gap-1 mb-1">
                                <Droplets className="h-3 w-3 text-primary" />
                                <span className="text-[10px] text-muted-foreground">{t("landing.moisture")}</span>
                              </div>
                              <div className="h-8 rounded bg-gradient-to-b from-blue-200 to-blue-400 mb-1" />
                              <p className="text-xs font-bold text-primary">68%</p>
                            </div>
                          </div>
                          <div className="rounded-lg bg-primary/10 p-2 border border-primary/20">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[10px] font-semibold text-foreground">{t("landing.riskPrediction")}</span>
                              <TrendingUp className="h-3 w-3 text-primary" />
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <div className="h-1.5 w-1.5 rounded-full bg-green-500" />
                                <span className="text-[10px] text-muted-foreground">{t("landing.waterStressLow")}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <div className="h-1.5 w-1.5 rounded-full bg-yellow-500" />
                                <span className="text-[10px] text-muted-foreground">{t("landing.heatRiskMedium")}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                      {step.step === 3 && (
                        <div className="h-full flex flex-col space-y-2">
                          <div className="flex items-center gap-2">
                            <Bell className="h-3 w-3 text-primary" />
                            <span className="text-xs font-semibold text-foreground">{t("landing.smartRecommendations")}</span>
                          </div>
                          <div className="flex-1 space-y-2">
                            <div className="rounded-lg bg-primary/10 border border-primary/30 p-2.5">
                              <div className="flex items-start gap-2">
                                <AlertTriangle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                                <div className="flex-1">
                                  <p className="text-xs font-bold text-foreground mb-0.5">{t("landing.irrigateNow")}</p>
                                  <p className="text-[10px] text-muted-foreground">{t("landing.irrigateNowDesc")}</p>
                                </div>
                              </div>
                            </div>
                            <div className="rounded-lg bg-primary/5 border border-primary/20 p-2.5">
                              <div className="flex items-start gap-2">
                                <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                                <div className="flex-1">
                                  <p className="text-xs font-bold text-foreground mb-0.5">{t("landing.cropHealthGood")}</p>
                                  <p className="text-[10px] text-muted-foreground">{t("landing.cropHealthGoodDesc")}</p>
                                </div>
                              </div>
                            </div>
                            <div className="rounded-lg bg-primary/5 border border-primary/20 p-2.5">
                              <div className="flex items-start gap-2">
                                <TrendingUp className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                                <div className="flex-1">
                                  <p className="text-xs font-bold text-foreground mb-0.5">{t("landing.plantingWindow")}</p>
                                  <p className="text-[10px] text-muted-foreground">{t("landing.plantingWindowDesc")}</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
