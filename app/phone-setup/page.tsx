"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser, useAuth } from "@clerk/nextjs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/hooks/use-translation";
import { Phone, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function PhoneSetupPage() {
  const router = useRouter();
  const { isSignedIn, isLoaded } = useUser();
  const { getToken } = useAuth();
  const { toast } = useToast();
  const { t } = useTranslation();
  
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [testingSMS, setTestingSMS] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push("/");
      return;
    }
  }, [isLoaded, isSignedIn, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    // Validate phone number
    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(phone)) {
      setError("Please enter a valid 10-digit phone number");
      setLoading(false);
      return;
    }

    try {
      const token = await getToken();
      const response = await fetch("/api/users/phone", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ phone }),
      });

      const data = await response.json();

      if (!response.ok && !data.offline) {
        throw new Error(data.error || "Failed to save phone number");
      }

      // Always save to localStorage as backup
      try {
        const { user } = await import("@clerk/nextjs");
        // We'll store in localStorage with a key based on user ID
        // For now, use a simple key
        if (typeof window !== 'undefined') {
          const userPhoneKey = 'user_phone_number';
          localStorage.setItem(userPhoneKey, phone);
        }
      } catch (storageError) {
        console.warn("Failed to save to localStorage:", storageError);
      }

      toast({
        title: data.offline ? "Phone number saved locally" : "Phone number saved",
        description: data.offline 
          ? "Your phone number has been saved locally. It will be synced to the database when available."
          : "Your phone number has been saved successfully. You will receive SMS alerts for important farm notifications.",
      });

      // Redirect to farms page
      setTimeout(() => {
        router.push("/farms");
      }, 1000);
    } catch (err: any) {
      console.error("Error saving phone number:", err);
      // Even if API fails, try to save to localStorage
      try {
        if (typeof window !== 'undefined') {
          const userPhoneKey = 'user_phone_number';
          localStorage.setItem(userPhoneKey, phone);
          toast({
            title: "Phone number saved locally",
            description: "Your phone number has been saved locally. It will be synced when the database is available.",
          });
          setTimeout(() => {
            router.push("/farms");
          }, 1000);
          return;
        }
      } catch (storageError) {
        console.error("Failed to save to localStorage:", storageError);
      }
      setError(err.message || "Failed to save phone number. Please try again.");
      setLoading(false);
    }
  };

  if (!isLoaded || !isSignedIn) {
    return null;
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-16">
      <Card className="w-full max-w-md mx-auto">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
            <Phone className="w-6 h-6 text-primary" />
          </div>
          <CardTitle className="text-2xl">Add Your Phone Number</CardTitle>
          <CardDescription>
            We'll send you SMS alerts for important farm notifications like irrigation reminders, weather warnings, and crop health updates.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="phone">{t("common.phoneNumber")}</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="9876543210"
                value={phone}
                onChange={(e) => {
                  // Only allow digits
                  const value = e.target.value.replace(/\D/g, "").slice(0, 10);
                  setPhone(value);
                  setError("");
                }}
                required
                maxLength={10}
                disabled={loading}
                className="text-lg"
              />
              <p className="text-xs text-muted-foreground">
                {t("common.noSpam")}
              </p>
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={loading || phone.length !== 10}
            >
              {loading ? t("common.loading") : "Save & Continue"}
            </Button>

            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={() => router.push("/farms")}
              disabled={loading || testingSMS}
            >
              Skip for now
            </Button>

            {phone.length === 10 && (
              <div className="pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={async () => {
                    setError("");
                    setTestingSMS(true);
                    
                    try {
                      const token = await getToken();
                      const response = await fetch("/api/alerts/test-sms", {
                        method: "POST",
                        headers: {
                          "Content-Type": "application/json",
                          Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({ phone }),
                      });

                      const data = await response.json();

                      if (response.ok && data.success) {
                        setError("");
                        toast({
                          title: "Test SMS Sent! 📱",
                          description: `SMS sent to ${data.phoneNumber}. Check your phone - it may take a few seconds to arrive.`,
                        });
                      } else {
                        let errorMessage = data.details || data.error || "Failed to send test SMS";
                        
                        if (data.troubleshooting) {
                          errorMessage = `${errorMessage}\n\n💡 ${data.troubleshooting}`;
                        }
                        
                        setError(errorMessage);
                        toast({
                          title: "Failed to Send SMS",
                          description: errorMessage.substring(0, 150),
                          variant: "destructive",
                        });
                      }
                    } catch (err: any) {
                      console.error("Error sending test SMS:", err);
                      const errorMessage = err.message || "Failed to send test SMS. Please try again.";
                      setError(errorMessage);
                      toast({
                        title: "Failed to Send SMS",
                        description: errorMessage.substring(0, 100),
                        variant: "destructive",
                      });
                    } finally {
                      setTestingSMS(false);
                    }
                  }}
                  disabled={loading || testingSMS || phone.length !== 10}
                >
                  {testingSMS ? "Sending..." : "📱 Test SMS"}
                </Button>
                <p className="text-xs text-muted-foreground text-center mt-2">
                  Test if SMS alerts are working
                </p>
              </div>
            )}

          </form>
        </CardContent>
      </Card>
    </div>
  );
}
