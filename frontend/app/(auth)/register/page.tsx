"use client";
import { use, useCallback, useState } from "react";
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

export default function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const next = safeNext(use(searchParams).next);
  const router = useRouter();
  const { register, googleLogin } = useAuthStore();
  const { push } = useToast();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState(""); // Thêm state cho nhập lại mật khẩu
  const [gender, setGender] = useState<"male" | "female">("male");
  const [isLoading, setIsLoading] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const handleGoogleCredential = useCallback(async (credential: string) => {
    try {
      setError(null);
      setIsLoading(true);
      await googleLogin(credential, gender);
      push("Đăng nhập Google thành công", "success");
      router.replace(next ?? "/home");
    } catch (err: unknown) {
      const message = getAuthErrorMessage(err, "Đăng nhập Google thất bại");
      setError(message);
      push(message, "error");
    } finally {
      setIsLoading(false);
    }
  }, [gender, googleLogin, push, router, next]);

  const handleGoogleError = useCallback((message: string) => {
    setError(message);
    push(message, "error");
  }, [push]);

  return (
    <div>
      <h1 className="mb-5 text-[28px] font-bold">Tạo tài khoản</h1>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!username.trim()) {
            setError("Vui lòng nhập username");
            return;
          }
          if (!email.includes("@")) {
            setError("Email không hợp lệ");
            return;
          }
          if (password.length < 6) {
            setError("Mật khẩu tối thiểu 6 ký tự");
            return;
          }
          if (password !== confirmPassword) {
            setError("Mật khẩu nhập lại không khớp");
            return;
          }
          try {
            setError(null);
            setIsLoading(true);
            await register(username, email, password, gender);
            push("Tạo tài khoản thành công", "success");
            router.replace(next ?? "/home");
          } catch (err: unknown) {
            const message = getAuthErrorMessage(err, "Đăng ký thất bại");
            setError(message);
            push(message, "error");
          } finally {
            setIsLoading(false);
          }
        }}
      >
        <input className="h-13 w-full rounded-md border border-line-strong bg-transparent px-4 outline-none placeholder:text-faint focus:border-sky focus:ring-1 focus:ring-sky" placeholder="Tên người dùng" aria-label="Tên người dùng" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
        <input className="h-13 w-full rounded-md border border-line-strong bg-transparent px-4 outline-none placeholder:text-faint focus:border-sky focus:ring-1 focus:ring-sky" placeholder="Email" aria-label="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className="h-13 w-full rounded-md border border-line-strong bg-transparent px-4 outline-none placeholder:text-faint focus:border-sky focus:ring-1 focus:ring-sky" type="password" placeholder="Mật khẩu" aria-label="Mật khẩu" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <input className="h-13 w-full rounded-md border border-line-strong bg-transparent px-4 outline-none placeholder:text-faint focus:border-sky focus:ring-1 focus:ring-sky" type="password" placeholder="Nhập lại mật khẩu" aria-label="Nhập lại mật khẩu" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
        <fieldset>
          <legend className="sr-only">Giới tính</legend>
          <div className="grid grid-cols-2 gap-2">
            {([["male", "Nam"], ["female", "Nữ"]] as const).map(([value, name]) => (
              <label key={value} className={`flex h-12 cursor-pointer items-center justify-center rounded-md text-sm font-bold has-focus-visible:ring-2 has-focus-visible:ring-brand ${gender === value ? "bg-brand text-white" : "bg-raised"}`}>
                <input type="radio" name="gender" checked={gender === value} onChange={() => setGender(value)} className="sr-only" />{name}
              </label>
            ))}
          </div>
        </fieldset>
        {error && <p role="alert" className="message-in rounded-md bg-danger-bg px-4 py-3 text-sm font-semibold text-danger">{error}</p>}
        <button type="submit" disabled={isLoading} className="flex h-13 w-full items-center justify-center gap-2 rounded-md bg-brand font-bold text-white hover:bg-brand-strong disabled:opacity-70">
          {isLoading && <Loader2 size={18} className="animate-spin" />}{isLoading ? "Đang tạo tài khoản…" : "Đăng ký"}
        </button>
      </form>
      <div className="my-4 flex items-center gap-3 text-sm text-faint">
        <div className="h-px flex-1 bg-line" />
        hoặc
        <div className="h-px flex-1 bg-line" />
      </div>
      <GoogleLoginButton text="signup_with" onCredential={handleGoogleCredential} onError={handleGoogleError} />
      <p className="mt-4 text-sm text-muted">
        Đã có tài khoản?{" "}
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-bold text-sky hover:underline">
          Đăng nhập ngay
        </Link>
      </p>
      <Link href="/" className="mt-1 inline-flex min-h-11 items-center text-sm text-muted hover:text-white">
        Quay về trang chính
      </Link>
    </div>
  );
}
