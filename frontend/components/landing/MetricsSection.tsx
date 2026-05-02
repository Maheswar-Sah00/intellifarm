"use client";

import { Button } from "@/components/ui/button";
import { ArrowRight, BarChart3, Activity } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { SignUpButton } from "@clerk/nextjs";
import { useTranslation } from "@/lib/hooks/use-translation";

export function MetricsSection() {
  const { t } = useTranslation();

  return (
    <>
      <section className="bg-muted/30 py-24 sm:py-32">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mx-auto grid max-w-7xl gap-16 lg:grid-cols-2 lg:gap-24">
            {/* Left side - Visual */}
            <div className="relative order-2 lg:order-1">
              <div className="relative grid grid-cols-2 gap-4">
                <Card className="col-span-2 h-56 bg-gradient-to-br from-purple-500/10 to-purple-500/5 p-6">
                  <div className="flex h-full flex-col justify-between">
                    <BarChart3 className="h-8 w-8 text-purple-600" />
                    <div>
                      <h3 className="mb-2 font-semibold">Comprehensive Analytics</h3>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Water Usage</span>
                          <span className="font-semibold">-15%</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Yield Increase</span>
                          <span className="font-semibold">+12%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
                <Card className="h-40 bg-gradient-to-br from-orange-500/10 to-orange-500/5 p-4">
                  <Activity className="mb-2 h-6 w-6 text-orange-600" />
                  <p className="text-sm font-semibold">Active Farms</p>
                  <p className="text-3xl font-bold text-orange-600">24</p>
                </Card>
                <Card className="h-40 bg-gradient-to-br from-cyan-500/10 to-cyan-500/5 p-4">
                  <p className="mb-2 text-sm font-semibold">{t("farms.healthScore")}</p>
                  <p className="text-3xl font-bold text-cyan-600">78</p>
                  <p className="text-xs text-muted-foreground">Avg across farms</p>
                </Card>
              </div>
            </div>

            {/* Right side - Text */}
            <div className="flex flex-col justify-center order-1 lg:order-2">
              <h2 className="mb-6 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
                Comprehensive Metrics For All Your Farms
              </h2>
              <p className="mb-8 text-lg leading-8 text-muted-foreground">
                Monitor the metrics that matter and keep a pulse on your farm health. Compare performance week over week to track progress and consistently improve your yields and resource efficiency.
              </p>
              <SignUpButton mode="modal">
              <Button 
                size="lg" 
                variant="outline"
                className="group h-12 w-fit border-2 border-foreground bg-transparent px-8 hover:bg-foreground hover:text-background"
              >
                Try It for Free
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
              </SignUpButton>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
