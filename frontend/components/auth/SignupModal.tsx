"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { validatePhoneNumber } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { OTPModal } from "./OTPModal";
import { useRouter } from "next/navigation";
import { useTranslation } from "@/lib/hooks/use-translation";
import { authAPI } from "@/lib/api/client";
import { useToast } from "@/components/ui/use-toast";

interface SignupModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SignupModal({ open, onOpenChange }: SignupModalProps) {
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [language, setLanguage] = useState("en");
  const [error, setError] = useState("");
  const [otpOpen, setOtpOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const setLanguageStore = useStore((state) => state.setLanguage);
  const router = useRouter();
  const { t } = useTranslation();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!validatePhoneNumber(phone)) {
      setError(t("common.enterValidPhone"));
      setLoading(false);
      return;
    }

    try {
      await authAPI.signup(phone, name || undefined);
      setOtpOpen(true);
      toast({
        title: t("common.otpSent"),
        description: t("common.checkPhone"),
      });
    } catch (err: any) {
      setError(err.message || t("common.signupFailed"));
      toast({
        title: t("common.error"),
        description: err.message || t("common.signupFailed"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLanguageChange = (lang: string) => {
    setLanguage(lang);
    setLanguageStore(lang);
  };

  const handleSuccess = () => {
    setOtpOpen(false);
    onOpenChange(false);
    // Redirect to dashboard after successful signup
    router.push("/farms");
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("common.getStarted")}</DialogTitle>
            <DialogDescription>
              {t("common.noSpam")}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone">{t("common.phoneNumber")} *</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={error ? "border-red-500" : ""}
                required
                aria-label={t("common.phoneNumber")}
              />
              {error && <p className="text-sm text-red-500">{error}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">{t("common.name")} ({t("common.optional")})</Label>
              <Input
                id="name"
                type="text"
                placeholder={t("common.yourName")}
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-label={t("common.name")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="language">{t("common.preferredLanguage")}</Label>
              <Select value={language} onValueChange={handleLanguageChange}>
                <SelectTrigger id="language">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="hi">हिंदी</SelectItem>
                  <SelectItem value="te">తెలుగు</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? t("common.sending") : t("common.continue")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <OTPModal
        open={otpOpen}
        onOpenChange={setOtpOpen}
        phone={phone}
        name={name}
        onSuccess={handleSuccess}
      />
    </>
  );
}
