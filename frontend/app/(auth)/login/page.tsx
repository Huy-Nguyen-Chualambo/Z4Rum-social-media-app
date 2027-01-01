"use client";
import { use, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Loader2 } from "@/lib/ui/icons";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { useToast } from "@/lib/ui/toast";
import { safeNext } from "@/lib/utils/nextPath";
import { GoogleLoginButton } from "../GoogleLoginButton";

const getAuthErrorMessage = (error: unknown, fallback: string) => {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { error?: string } } }).response;
    return response?.data?.error || fallback;
  }
  return fallback;
};

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const next = safeNext(use(searchParams).next);
  const router = useRouter();
  const { login, googleLogin, token } = useAuthStore();
  const { push } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (token) {
      router.replace(next ?? "/home");
    }
  }, [token, router, next]);

  const [error, setError] = useState<string | null>(null);
  // On by default: most people sign in on their own phone. Untick on a shared computer.
  const [remember, setRemember] = useState(true);

  const handleGoogleCredential = useCallback(async (credential: string) => {
    try {
      setError(null);
      setIsLoading(true);
      await googleLogin(credential, undefined, remember);
      push("Đăng nhập Google thành công", "success");
    } catch (err: unknown) {
      const message = getAuthErrorMessage(err, "Đăng nhập Google thất bại");
      setError(message);
      push(message, "error");
    } finally {
      setIsLoading(false);
    }
  }, [googleLogin, push, remember]);

  const handleGoogleError = useCallback((message: string) => {
    setError(message);
    push(message, "error");
  }, [push]);

  return (
    <div>
      <h1 className="mb-5 text-[28px] font-bold">Đăng nhập</h1>
      {next && (
        <p className="-mt-2 mb-4 text-sm text-muted">
          Đăng nhập xong bạn sẽ quay lại đúng chỗ đang xem.
        </p>
      )}
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!email.includes("@")) {
            setError("Email không hợp lệ");
            return;
          }
          if (password.length < 6) {
            setError("Mật khẩu tối thiểu 6 ký tự");
            return;
          }
          try {
            setError(null);
            setIsLoading(true);
            await login(email, password, remember);
            push("Đăng nhập thành công", "success");
          } catch (err: unknown) {
            const message = getAuthErrorMessage(err, "Đăng nhập thất bại");
            setError(message);
            push(message, "error");
          } finally {
            setIsLoading(false);
          }
        }}
      >
        <input className="h-13 w-full rounded-md border border-line-strong bg-transparent px-4 outline-none placeholder:text-faint focus:border-sky focus:ring-1 focus:ring-sky" placeholder="Email" aria-label="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="h-13 w-full rounded-md border border-line-strong bg-transparent px-4 outline-none placeholder:text-faint focus:border-sky focus:ring-1 focus:ring-sky" placeholder="Mật khẩu" aria-label="Mật khẩu" autoComplete="current-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 accent-brand" />
          Ghi nhớ đăng nhập
        </label>
        {error && <p role="alert" className="message-in rounded-md bg-danger-bg px-4 py-3 text-sm font-semibold text-danger">{error}</p>}
        <button type="submit" disabled={isLoading} className="flex h-13 w-full items-center justify-center gap-2 rounded-md bg-brand font-bold text-white hover:bg-brand-strong disabled:opacity-70">
          {isLoading && <Loader2 size={18} className="animate-spin" />}{isLoading ? "Đang đăng nhập…" : "Đăng nhập"}
        </button>
      </form>
      <div className="my-4 flex items-center gap-3 text-sm text-faint">
        <div className="h-px flex-1 bg-line" />
        hoặc
        <div className="h-px flex-1 bg-line" />
      </div>
      <GoogleLoginButton onCredential={handleGoogleCredential} onError={handleGoogleError} />
      <p className="mt-4 text-sm text-muted">
        Chưa có tài khoản?{" "}
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="font-bold text-sky hover:underline">
          Đăng ký ngay
        </Link>
      </p>
      <Link href="/" className="mt-1 inline-flex min-h-11 items-center text-sm text-muted hover:text-white">
        Quay về trang chính
      </Link>
    </div>
  );
}
