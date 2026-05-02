"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Download, Trash2, AlertTriangle } from "lucide-react";
import { useTranslation } from "@/lib/hooks/use-translation";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useStore } from "@/lib/store";

export function PrivacySettings() {
  const { toast } = useToast();
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const { t } = useTranslation();
  const [isDeleting, setIsDeleting] = useState(false);
  const setFarms = useStore((state) => state.setFarms);
  const setAlerts = useStore((state) => state.setAlerts);

  const handleExport = () => {
    toast({
      title: t("settings.exportingData"),
      description: t("settings.exportingDataDescription"),
    });
  };

  const handleDeleteAccount = async () => {
    if (!user || !isLoaded) return;

    setIsDeleting(true);
    
    try {
      // Call API to delete all user data from database
      const response = await fetch('/api/users/delete', {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete account data');
      }

      // Clear local storage
      if (typeof window !== 'undefined') {
        localStorage.clear();
        sessionStorage.clear();
      }

      // Clear Zustand store
      setFarms([]);
      setAlerts([]);

      // Delete Clerk account
      await user.delete();

      toast({
        title: t("settings.accountDeleted"),
        description: t("settings.accountDeletedDescription"),
      });

      // Redirect to landing page
      router.push('/');
    } catch (error: any) {
      console.error('Error deleting account:', error);
      toast({
        title: t("common.error"),
        description: error.message || t("settings.accountDeleteError"),
        variant: "destructive",
      });
      setIsDeleting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("settings.privacy")}</CardTitle>
        <CardDescription>{t("settings.privacyDescription")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button variant="outline" onClick={handleExport}>
          <Download className="mr-2 h-4 w-4" />
          {t("settings.exportData")}
        </Button>
        
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="destructive" disabled={isDeleting}>
              <Trash2 className="mr-2 h-4 w-4" />
              {isDeleting ? t("settings.deleting") : t("settings.deleteAccount")}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                {t("settings.deleteAccountConfirm")}
              </DialogTitle>
              <DialogDescription className="space-y-2 pt-2">
                <p>{t("settings.deleteAccountWarning")}</p>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  <li>{t("settings.deleteAccountWarning1")}</li>
                  <li>{t("settings.deleteAccountWarning2")}</li>
                  <li>{t("settings.deleteAccountWarning3")}</li>
                </ul>
                <p className="font-semibold text-destructive mt-4">
                  {t("settings.deleteAccountFinal")}
                </p>
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button
                  variant="outline"
                  disabled={isDeleting}
                >
                  {t("common.cancel")}
                </Button>
              </DialogClose>
              <Button
                onClick={handleDeleteAccount}
                disabled={isDeleting}
                variant="destructive"
              >
                {isDeleting ? t("settings.deleting") : t("settings.deleteAccountConfirmButton")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}

