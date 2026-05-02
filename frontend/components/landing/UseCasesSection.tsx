"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sprout, GraduationCap, Building2 } from "lucide-react";
import { useTranslation } from "@/lib/hooks/use-translation";

export function UseCasesSection() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState("farmers");

  const useCases = {
    farmers: {
      icon: Sprout,
      title: t("landing.useCase1Title"),
      description: t("landing.useCase1Description"),
      items: [
        t("landing.useCase1Item1"),
        t("landing.useCase1Item2"),
        t("landing.useCase1Item3"),
      ],
    },
    universities: {
      icon: GraduationCap,
      title: t("landing.useCase2Title"),
      description: t("landing.useCase2Description"),
      items: [
        t("landing.useCase2Item1"),
        t("landing.useCase2Item2"),
        t("landing.useCase2Item3"),
      ],
    },
    organizations: {
      icon: Building2,
      title: t("landing.useCase3Title"),
      description: t("landing.useCase3Description"),
      items: [
        t("landing.useCase3Item1"),
        t("landing.useCase3Item2"),
        t("landing.useCase3Item3"),
      ],
    },
  };

  return (
    <section className="bg-background py-20 sm:py-28">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center mb-16">
          <h2 className="mb-4 font-serif text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            {t("landing.useCasesTitle")}
          </h2>
          <p className="text-lg leading-relaxed text-muted-foreground">
            {t("landing.useCasesSubtitle")}
          </p>
        </div>
        <div className="mx-auto max-w-4xl">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-muted/50 p-1.5 h-auto">
              <TabsTrigger
                value="farmers"
                className="data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-sm py-3"
              >
                <Sprout className="mr-2 h-4 w-4" />
                {t("landing.farmers")}
              </TabsTrigger>
              <TabsTrigger
                value="universities"
                className="data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-sm py-3"
              >
                <GraduationCap className="mr-2 h-4 w-4" />
                {t("landing.universities")}
              </TabsTrigger>
              <TabsTrigger
                value="organizations"
                className="data-[state=active]:bg-white data-[state=active]:text-foreground data-[state=active]:shadow-sm py-3"
              >
                <Building2 className="mr-2 h-4 w-4" />
                {t("landing.organizations")}
              </TabsTrigger>
            </TabsList>
            {Object.entries(useCases).map(([key, useCase]) => {
              const Icon = useCase.icon;
              return (
                <TabsContent key={key} value={key} className="mt-8">
                  <div className="rounded-2xl border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-white p-10 shadow-lg">
                    <div className="mb-6 flex items-center gap-4">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary/80 text-white shadow-lg">
                        <Icon className="h-8 w-8" />
                      </div>
                      <div>
                        <h3 className="text-2xl font-bold text-foreground">
                          {useCase.title}
                        </h3>
                        <p className="text-muted-foreground">{useCase.description}</p>
                      </div>
                    </div>
                    <ul className="space-y-3">
                      {useCase.items.map((item, itemIndex) => (
                        <li
                          key={itemIndex}
                          className="flex items-center gap-3 text-base text-foreground"
                        >
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10">
                            <div className="h-2 w-2 rounded-full bg-primary" />
                          </div>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </TabsContent>
              );
            })}
          </Tabs>
        </div>
      </div>
    </section>
  );
}
