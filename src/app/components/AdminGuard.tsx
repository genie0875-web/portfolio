import { useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../../lib/supabaseClient";

// 관리 화면(/admin, /sort, /manage)은 이 이메일로 로그인해야만 열린다.
// 실제 쓰기 권한은 Supabase RLS 정책에서 같은 이메일로 한 번 더 막는다.
const ADMIN_EMAIL = "genie0875@gmail.com";

const box: React.CSSProperties = {
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "#f5f5f5",
  padding: 24,
};

const card: React.CSSProperties = {
  width: "100%",
  maxWidth: 380,
  background: "#fff",
  borderRadius: 16,
  padding: 32,
  boxShadow: "0 4px 24px rgba(0,0,0,0.06)",
};

const button: React.CSSProperties = {
  width: "100%",
  padding: "12px 16px",
  borderRadius: 10,
  border: "none",
  background: "#111",
  color: "#fff",
  fontSize: 15,
  fontWeight: 600,
  cursor: "pointer",
};

function AdminBar({ email }: { email: string }) {
  return (
    <div
      style={{
        position: "fixed",
        right: 16,
        bottom: 16,
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        gap: 10,
        background: "#111",
        color: "#fff",
        borderRadius: 999,
        padding: "8px 8px 8px 14px",
        fontSize: 12,
        boxShadow: "0 4px 16px rgba(0,0,0,0.2)",
      }}
    >
      <span style={{ opacity: 0.8 }}>{email}</span>
      <a href="/admin" style={{ color: "#fff" }}>등록</a>
      <a href="/manage" style={{ color: "#fff" }}>관리</a>
      <a href="/sort" style={{ color: "#fff" }}>순서</a>
      <button
        onClick={() => supabase.auth.signOut()}
        style={{
          border: "none",
          borderRadius: 999,
          padding: "6px 12px",
          background: "#fff",
          color: "#111",
          fontSize: 12,
          fontWeight: 600,
          cursor: "pointer",
        }}
      >
        로그아웃
      </button>
    </div>
  );
}

function LoginForm() {
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  async function sendLink() {
    setStatus("sending");
    setMessage("");
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        shouldCreateUser: false,
        emailRedirectTo: window.location.origin + window.location.pathname,
      },
    });
    if (error) {
      setStatus("error");
      setMessage(error.message);
    } else {
      setStatus("sent");
    }
  }

  return (
    <div style={box}>
      <div style={card}>
        <h1 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 8px" }}>관리자 로그인</h1>
        <p style={{ fontSize: 14, color: "#666", margin: "0 0 24px", lineHeight: 1.5 }}>
          이메일로 로그인 링크를 보내드려요. 메일의 링크를 누르면 바로 들어와요.
        </p>
        {status === "sent" ? (
          <p style={{ fontSize: 14, color: "#111", lineHeight: 1.6 }}>
            <b>{email}</b>로 로그인 링크를 보냈어요.
            <br />
            메일함(스팸함 포함)을 확인해 주세요.
          </p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendLink();
            }}
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                width: "100%",
                padding: "12px 14px",
                borderRadius: 10,
                border: "1px solid #ddd",
                fontSize: 15,
                marginBottom: 12,
                boxSizing: "border-box",
              }}
            />
            <button type="submit" style={button} disabled={status === "sending"}>
              {status === "sending" ? "보내는 중..." : "로그인 링크 받기"}
            </button>
            {status === "error" && (
              <p style={{ color: "#d33", fontSize: 13, marginTop: 12 }}>
                링크를 보내지 못했어요: {message}
              </p>
            )}
          </form>
        )}
        <p style={{ marginTop: 24, fontSize: 13 }}>
          <a href="/" style={{ color: "#666" }}>← 사이트로 돌아가기</a>
        </p>
      </div>
    </div>
  );
}

function NotAllowed({ email }: { email: string }) {
  return (
    <div style={box}>
      <div style={card}>
        <h1 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 8px" }}>접근 권한이 없어요</h1>
        <p style={{ fontSize: 14, color: "#666", margin: "0 0 24px" }}>
          {email} 계정은 관리자가 아니에요.
        </p>
        <button style={button} onClick={() => supabase.auth.signOut()}>
          로그아웃
        </button>
      </div>
    </div>
  );
}

export function AdminGuard({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!ready) return <div style={box}>확인 중...</div>;
  if (!session) return <LoginForm />;

  const email = session.user.email ?? "";
  if (email.toLowerCase() !== ADMIN_EMAIL) return <NotAllowed email={email} />;

  return (
    <>
      {children}
      <AdminBar email={email} />
    </>
  );
}

export function withAdminGuard(Component: React.ComponentType) {
  return function Guarded() {
    return (
      <AdminGuard>
        <Component />
      </AdminGuard>
    );
  };
}
