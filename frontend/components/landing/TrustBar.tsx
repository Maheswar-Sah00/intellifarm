import { Building2, Sprout, Leaf, Wheat, TreePine, Tractor } from "lucide-react";
import { useTranslation } from "@/lib/hooks/use-translation";

export function TrustBar() {
  const { t } = useTranslation();
  const logos = [
    { icon: Building2, name: "AgriTech Solutions" },
    { icon: Sprout, name: "FarmSmart" },
    { icon: Leaf, name: "CropCare" },
    { icon: Wheat, name: "GreenFields" },
    { icon: TreePine, name: "AgriData" },
    { icon: Tractor, name: "FarmIntel" },
  ];

  return (
    <section className="border-y border-border/50 bg-primary/5 py-12">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <p className="mb-8 text-center text-sm font-medium uppercase tracking-wide text-muted-foreground">
          {t("common.trustedBy")}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-12 opacity-70 grayscale transition-all hover:opacity-100 hover:grayscale-0">
          {logos.map((logo, index) => {
            const Icon = logo.icon;
            return (
              <div
                key={index}
                className="flex items-center gap-2 transition-opacity hover:opacity-100"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 text-primary">
                  <Icon className="h-6 w-6" />
                </div>
                <span className="text-sm font-semibold text-foreground">{logo.name}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

