"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/shell/logo";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { demoAccounts } from "@/lib/demo-accounts";
import { services } from "@/services";
import { SignInError } from "@/services/contract";

export function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  // Berlaku setelah login di sini, di tab lain, atau jika memang sudah masuk.
  useEffect(() => {
    let isActive = true;
    const leaveIfSignedIn = () => {
      services.getProfile().then(
        (profile) => {
          if (isActive && profile) router.replace("/kasir");
        },
        () => {},
      );
    };
    leaveIfSignedIn();
    const unsubscribe = services.subscribe(leaveIfSignedIn);
    return () => {
      isActive = false;
      unsubscribe();
    };
  }, [router]);

  async function signIn(account: { email: string; password: string }) {
    setIsPending(true);
    setError(null);
    try {
      await services.signIn(account.email, account.password);
      setPassword("");
    } catch (cause) {
      setError(
        cause instanceof SignInError
          ? cause.message
          : "Gagal masuk. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setIsPending(false);
    }
  }

  return (
    <main className="flex min-h-dvh bg-surface">
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-2.5 text-brand">
            <LogoMark className="size-9" />
            <span className="text-2xl font-extrabold tracking-tight">
              Ngopskuy
            </span>
          </div>
          <h1 className="mt-8 text-2xl font-bold">Masuk ke akunmu</h1>

          <form
            className="mt-6 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              signIn({ email, password });
            }}
          >
            <Field
              label="Email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <Field
              label="Kata sandi"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {error && (
              <p
                role="alert"
                className="rounded-control bg-danger-soft px-4 py-3 text-sm font-semibold text-danger"
              >
                {error}
              </p>
            )}
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={isPending}
            >
              Masuk
            </Button>
          </form>

          <div className="mt-8 border-t border-line pt-6">
            <p className="text-sm text-muted">
              Hanya ingin mencoba? Masuk dengan akun demo.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Button
                variant="secondary"
                disabled={isPending}
                onClick={() => signIn(demoAccounts.kasir)}
              >
                Demo kasir
              </Button>
              <Button
                variant="secondary"
                disabled={isPending}
                onClick={() => signIn(demoAccounts.admin)}
              >
                Demo admin
              </Button>
            </div>
          </div>
        </div>
      </div>
      <div className="relative hidden flex-1 bg-[#f6e4cd] md:block">
        <Image
          src="/menu/gula-aren.svg"
          alt=""
          fill
          unoptimized
          loading="eager"
          className="object-contain"
        />
      </div>
    </main>
  );
}
