import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight text-fg mb-1 text-center">
        Bienvenido
      </h1>
      <p className="text-sm text-fg-muted text-center mb-8">
        Entra con tu cuenta para acceder al brand HQ.
      </p>
      <LoginForm />
    </div>
  );
}
