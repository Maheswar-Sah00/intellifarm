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
import { useStore } from "@/lib/store";
import { useToast } from "@/components/ui/use-toast";
import { useRouter } from "next/navigation";
import { useTranslation } from "@/lib/hooks/use-translation";
import { authAPI } from "@/lib/api/client";

interface OTPModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  phone: string;
  name: string;
  onSuccess: () => void;
}

export function OTPModal({ open, onOpenChange, phone, name, onSuccess }: OTPModalProps) {
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const setUser = useStore((state) => state.setUser);
  const { toast } = useToast();
  const router = useRouter();
  const { t } = useTranslation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (otp.length !== 6) {
      toast({
        title: t("common.invalidOTP"),
        description: t("common.enterValidOTP"),
        variant: "destructive",
      });
      return;
    }
    
    setLoading(true);

    try {
      const result = await authAPI.verify(phone, otp);
      setUser({
        id: result.user.id,
        phone: result.user.phone,
        name: result.user.name,
        language: result.user.language,
        createdAt: new Date().toISOString(),
      });
      toast({
        title: t("common.welcomeTo"),
        description: t("common.accountCreated"),
      });
      onSuccess();
    } catch (err: any) {
      toast({
        title: t("common.invalidOTP"),
        description: err.message || t("common.enterValidOTP"),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("common.verifyOTP")}</DialogTitle>
          <DialogDescription>
            {t("common.otpSent")} {phone}. {t("common.enterItBelow")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="otp">OTP</Label>
            <Input
              id="otp"
              type="text"
              placeholder="123456"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              maxLength={6}
              required
              aria-label="OTP code"
              className="text-center text-2xl tracking-widest"
            />
            {process.env.NODE_ENV === 'development' && (
              <p className="text-xs text-muted-foreground text-center">
                {t("common.forDemo")}
              </p>
            )}
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? t("common.verifying") : t("common.verifyContinue")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
