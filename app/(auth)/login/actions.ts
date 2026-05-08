"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type SignInState = {
  error: string | null;
};

export async function signIn(
  _prev: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Email y contraseña son obligatorios." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: translate(error.message) };
  }

  redirect("/");
}

function translate(msg: string): string {
  if (/Invalid login credentials/i.test(msg)) {
    return "Email o contraseña incorrectos.";
  }
  if (/Email not confirmed/i.test(msg)) {
    return "Confirma tu email antes de entrar.";
  }
  return msg;
}
