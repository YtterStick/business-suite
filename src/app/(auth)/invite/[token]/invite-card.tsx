"use client";

import * as React from "react";
import type { MembershipRole } from "@prisma/client";
import Link from "next/link";

import {
  acceptExistingUserInviteAction,
  registerAndAcceptInviteAction,
  signOutAndStayOnInviteAction,
} from "@/app/(auth)/invite/[token]/actions";
import { AuthDivider, GoogleAuthButton } from "@/components/brand/google-auth-button";
import { TactiqLoader, TactiqMark, TactiqSpinner } from "@/components/brand/tactiq-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { ROLE_LABEL } from "@/lib/rbac";

interface InviteAcceptanceCardProps {
  token: string;
  organizationName: string;
  invitedEmail: string | null;
  role: MembershipRole;
  invitedByName: string | null;
  signedInEmail: string | null;
}

export function InviteAcceptanceCard({
  token,
  organizationName,
  invitedEmail,
  role,
  invitedByName,
  signedInEmail,
}: InviteAcceptanceCardProps) {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();

  const isOpenLink = invitedEmail === null;
  const emailMatchesSession =
    signedInEmail !== null &&
    (isOpenLink || signedInEmail.toLowerCase() === invitedEmail.toLowerCase());
  const isBusy = isPending || googleLoading;

  const handleAcceptExisting = () => {
    setError(null);
    startTransition(async () => {
      const res = await acceptExistingUserInviteAction(token);
      if (!res.ok) setError(res.error.message);
    });
  };

  const handleRegisterAndAccept = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    startTransition(async () => {
      const res = await registerAndAcceptInviteAction({
        token,
        name,
        ...(isOpenLink ? { email } : {}),
        password,
      });
      if (!res.ok) setError(res.error.message);
    });
  };

  const handleSignOutToSwitch = () => {
    setError(null);
    startTransition(async () => {
      await signOutAndStayOnInviteAction(token);
    });
  };

  return (
    <>
      {isBusy && (
        <TactiqLoader
          overlay
          label={googleLoading ? "Connecting to Google..." : `Opening ${organizationName}...`}
          sublabel="Configuring your workspace access & projects"
        />
      )}
      <Card className="w-full max-w-md border-border/80 bg-card/95 shadow-sm">
        <CardHeader className="space-y-2 text-center">
          <TactiqMark animated className="mx-auto size-10" />
          <CardTitle className="text-xl">Join {organizationName}</CardTitle>
          <CardDescription>
            {invitedByName ? `${invitedByName} invited ` : "You were invited "}
            {invitedEmail ? (
              <span className="font-medium text-foreground">{invitedEmail}</span>
            ) : (
              "you to join"
            )}{" "}
            as <Badge variant="secondary">{ROLE_LABEL[role]}</Badge>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {emailMatchesSession ? (
            <div className="space-y-3">
              {isOpenLink && signedInEmail && (
                <p className="text-center text-xs text-muted-foreground">
                  Signed in as <span className="font-medium text-foreground">{signedInEmail}</span>
                </p>
              )}
              <Button onClick={handleAcceptExisting} className="w-full" disabled={isBusy}>
                {isPending && <TactiqSpinner className="size-4" />}
                Accept &amp; Open {organizationName}
              </Button>
            </div>
          ) : signedInEmail && invitedEmail ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3.5 text-center text-xs text-destructive">
                <p className="font-semibold">This invitation is not for your account</p>
                <p className="mt-1 text-muted-foreground">
                  You are signed in as{" "}
                  <span className="font-medium text-foreground">{signedInEmail}</span>, but this
                  invite link is restricted to{" "}
                  <span className="font-medium text-foreground">{invitedEmail}</span>.
                </p>
              </div>
              <Button
                type="button"
                className="w-full"
                disabled={isBusy}
                onClick={handleSignOutToSwitch}
              >
                {isPending && <TactiqSpinner className="size-4" />}
                Sign out &amp; switch to {invitedEmail}
              </Button>
              <Button asChild type="button" variant="outline" className="w-full">
                <Link href="/login">Go to my workspace</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <GoogleAuthButton
                mode="login"
                inviteToken={token}
                label="Continue with Google to Join"
                onLoadingChange={setGoogleLoading}
              />
              <AuthDivider label="or create a password" />

              <form onSubmit={handleRegisterAndAccept} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="invite-name">Full name</Label>
                  <Input
                    id="invite-name"
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                {isOpenLink && (
                  <div className="space-y-2">
                    <Label htmlFor="invite-email">Work email</Label>
                    <Input
                      id="invite-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="invite-password">Create password</Label>
                  <PasswordInput
                    id="invite-password"
                    autoComplete="new-password"
                    minLength={8}
                    placeholder="Enter password (at least 8 characters)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="invite-confirm-password">Confirm password</Label>
                  <PasswordInput
                    id="invite-confirm-password"
                    autoComplete="new-password"
                    minLength={8}
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={isBusy}>
                  {isPending && <TactiqSpinner className="size-4" />}
                  Create Account &amp; Join
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  {invitedEmail
                    ? `Already have an account for ${invitedEmail}? `
                    : "Already have a Tactiq account? "}
                  <Link href="/login" className="font-medium text-primary hover:underline">
                    Sign in first
                  </Link>
                </p>
              </form>
            </div>
          )}

          {error && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {error}
            </p>
          )}
        </CardContent>
      </Card>
    </>
  );
}
