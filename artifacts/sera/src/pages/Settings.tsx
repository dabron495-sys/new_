import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Shell } from '@/components/layout/Shell';
import { useUpdateProfile, useGetMyVerificationStatus, useApplyForVerification, useGetSubscriptionSettings, useUpdateSubscriptionSettings } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BadgeCheck, Clock, XCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function Settings() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, user, role } = useAuth();
  const { toast } = useToast();
  const qc = useQueryClient();

  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation2] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState('');
  const [selfiePhotoUrl, setSelfiePhotoUrl] = useState('');
  const [subEnabled, setSubEnabled] = useState(false);
  const [subPrice, setSubPrice] = useState('100');

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || '');
      setBio(user.bio || '');
      setLocation2(user.location || '');
      setAvatarUrl(user.avatarUrl || '');
    }
  }, [user]);

  const updateProfile = useUpdateProfile();
  const { data: verification } = useGetMyVerificationStatus({ query: { enabled: isAuthenticated } } as any);
  const applyVerification = useApplyForVerification();
  const { data: subSettings } = useGetSubscriptionSettings({ query: { enabled: isAuthenticated && (role === 'creator' || role === 'admin') } } as any);
  const updateSub = useUpdateSubscriptionSettings();

  useEffect(() => {
    if (subSettings) {
      setSubEnabled((subSettings as any).isEnabled);
      setSubPrice(String((subSettings as any).monthlyPrice || 100));
    }
  }, [subSettings]);

  if (!authLoading && !isAuthenticated) { setLocation('/login'); return null; }

  const handleSaveProfile = () => {
    updateProfile.mutate({ data: { displayName, bio, location: location, avatarUrl } }, {
      onSuccess: () => { toast({ title: 'Profile saved!' }); qc.invalidateQueries(); },
      onError: () => toast({ title: 'Error saving profile', variant: 'destructive' }),
    });
  };

  const handleApplyVerification = () => {
    if (!profilePhotoUrl || !selfiePhotoUrl) { toast({ title: 'Both photos required', variant: 'destructive' }); return; }
    applyVerification.mutate({ data: { profilePhotoUrl, selfiePhotoUrl } }, {
      onSuccess: () => { toast({ title: 'Application submitted!' }); qc.invalidateQueries(); },
      onError: () => toast({ title: 'Error', variant: 'destructive' }),
    });
  };

  const handleSaveSub = () => {
    updateSub.mutate({ data: { isEnabled: subEnabled, monthlyPrice: parseFloat(subPrice) } }, {
      onSuccess: () => toast({ title: 'Subscription settings saved!' }),
      onError: () => toast({ title: 'Error', variant: 'destructive' }),
    });
  };

  const v = verification as any;
  const verificationStatus = v?.status;

  return (
    <Shell>
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <h1 className="text-3xl font-bold mb-8">Settings</h1>

        <Tabs defaultValue="profile">
          <TabsList className="mb-8">
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="verification">Verification</TabsTrigger>
            {(role === 'creator' || role === 'admin') && (
              <TabsTrigger value="subscription">Subscription</TabsTrigger>
            )}
          </TabsList>

          {/* Profile */}
          <TabsContent value="profile">
            <Card>
              <CardHeader><h2 className="font-semibold">Profile Information</h2></CardHeader>
              <CardContent className="space-y-4">
                <div><Label>Display Name</Label><Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="mt-1.5" /></div>
                <div><Label>Bio</Label><Textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} placeholder="Tell people about yourself…" className="mt-1.5" /></div>
                <div><Label>Location</Label><Input value={location} onChange={(e) => setLocation2(e.target.value)} placeholder="e.g. Addis Ababa" className="mt-1.5" /></div>
                <div><Label>Avatar URL</Label><Input value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} placeholder="https://…" className="mt-1.5" /></div>
                <Button onClick={handleSaveProfile} disabled={updateProfile.isPending}>
                  {updateProfile.isPending ? 'Saving…' : 'Save Profile'}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Verification */}
          <TabsContent value="verification">
            <Card>
              <CardHeader><h2 className="font-semibold flex items-center gap-2">Creator Verification </h2></CardHeader>
              <CardContent>
                {user?.isVerified ? (
                  <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-lg">
                    <div><p className="font-semibold text-emerald-700">Verified Creator</p><p className="text-sm text-emerald-600">Your account has been verified.</p></div>
                  </div>
                ) : verificationStatus === 'pending' ? (
                  <div className="flex items-center gap-3 p-4 bg-amber-50 rounded-lg">
                    <div><p className="font-semibold text-amber-700">Under Review</p><p className="text-sm text-amber-600">Your application is being reviewed. This usually takes 1-2 business days.</p></div>
                  </div>
                ) : verificationStatus === 'rejected' ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 p-4 bg-red-50 rounded-lg">
                      <div><p className="font-semibold text-red-700">Application Rejected</p><p className="text-sm text-red-600">{v?.rejectionReason || 'Please reapply with better photos.'}</p></div>
                    </div>
                    <VerificationForm profilePhotoUrl={profilePhotoUrl} setProfilePhotoUrl={setProfilePhotoUrl}
                      selfiePhotoUrl={selfiePhotoUrl} setSelfiePhotoUrl={setSelfiePhotoUrl}
                      onSubmit={handleApplyVerification} isPending={applyVerification.isPending} />
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-muted-foreground text-sm">Get verified to show the badge on your profile and products. Fee: <strong>300 ETB</strong> (one-time).</p>
                    <VerificationForm profilePhotoUrl={profilePhotoUrl} setProfilePhotoUrl={setProfilePhotoUrl}
                      selfiePhotoUrl={selfiePhotoUrl} setSelfiePhotoUrl={setSelfiePhotoUrl}
                      onSubmit={handleApplyVerification} isPending={applyVerification.isPending} />
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Subscription */}
          {(role === 'creator' || role === 'admin') && (
            <TabsContent value="subscription">
              <Card>
                <CardHeader><h2 className="font-semibold">Subscription Settings</h2></CardHeader>
                <CardContent className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Enable Subscriptions</p>
                      <p className="text-sm text-muted-foreground">Allow fans to subscribe to your content for a monthly fee</p>
                    </div>
                    <Switch checked={subEnabled} onCheckedChange={setSubEnabled} />
                  </div>
                  <div>
                    <Label>Monthly Price (ETB)</Label>
                    <Input type="number" min="10" value={subPrice} onChange={(e) => setSubPrice(e.target.value)} className="mt-1.5 w-40" />
                  </div>
                  <Button onClick={handleSaveSub} disabled={updateSub.isPending}>
                    {updateSub.isPending ? 'Saving…' : 'Save Settings'}
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </Shell>
  );
}

function VerificationForm({ profilePhotoUrl, setProfilePhotoUrl, selfiePhotoUrl, setSelfiePhotoUrl, onSubmit, isPending }: any) {
  return (
    <div className="space-y-3">
      <div><Label>Profile Photo URL (clear, professional)</Label><Input value={profilePhotoUrl} onChange={(e) => setProfilePhotoUrl(e.target.value)} placeholder="https://…" className="mt-1.5" /></div>
      <div><Label>Selfie with Sera + Date (holding paper)</Label><Input value={selfiePhotoUrl} onChange={(e) => setSelfiePhotoUrl(e.target.value)} placeholder="https://…" className="mt-1.5" /></div>
      <Button onClick={onSubmit} disabled={isPending}>{isPending ? 'Submitting…' : 'Submit Application'}</Button>
    </div>
  );
}
