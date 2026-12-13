function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function registerAccount(email: string, password: string) {
  const authResponse = await fetch("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "same-origin",
  });
  if (authResponse.status === 201) {
    const data: unknown = await authResponse.json();
    if (
      !isRecord(data) ||
      typeof data.id !== "string" ||
      typeof data.email !== "string" ||
      typeof data.isAdmin !== "boolean"
    ) {
      throw new Error("Invalid account response.");
    }

    return { id: data.id, email: data.email, isAdmin: data.isAdmin };
  }
  if (authResponse.status === 409) {
    let data: unknown;
    try {
      data = await authResponse.json();
    } catch (error) {
      throw new Error("Failed to create an account");
    }

    if (isRecord(data) && data.code === "email_taken") {
      throw new EmailTakenError("This email is already registered.");
    }
  }

  throw new Error("Failed to create an account");
}
export class EmailTakenError extends Error {}

export async function loginAccount(email: string, password: string) {
  const loginResponse = await fetch("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "same-origin",
  });
  if (loginResponse.status === 200) {
    const data: unknown = await loginResponse.json();
    if (
      !isRecord(data) ||
      typeof data.id !== "string" ||
      typeof data.email !== "string" ||
      typeof data.isAdmin !== "boolean"
    ) {
      throw new Error("Invalid login response");
    }
    return { id: data.id, email: data.email, isAdmin: data.isAdmin };
  }
  if (loginResponse.status === 401) {
    let data: unknown;
    try {
      data = await loginResponse.json();
    } catch (error) {
      throw new Error("Failed to login response");
    }
    if (isRecord(data) && data.code === "invalid_credentials") {
      throw new InvalidCredentialsError("Incorrect email or password.");
    }
  }
  throw new Error("Failed to login account");
}
export class InvalidCredentialsError extends Error {}

export async function getCurrentAccount() {
  const authResponse = await fetch("/api/auth/me", {
    method: "GET",
    credentials: "same-origin",
  });
  if (authResponse.status === 200) {
    const data: unknown = await authResponse.json();
    if (
      !isRecord(data) ||
      typeof data.id !== "string" ||
      typeof data.email !== "string" ||
      typeof data.isAdmin !== "boolean"
    ) {
      throw new Error("Invalid account response.");
    }
    return { id: data.id, email: data.email, isAdmin: data.isAdmin };
  }
  if (authResponse.status === 401) return null;

  throw new Error("Could not check the current session.");
}

export async function logoutAccount() {
  const logoutResponse = await fetch("/api/auth/logout", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "X-Luma-Action": "logout",
    },
  });
  if (logoutResponse.status === 204) return;
  throw new Error("There was a problem logging out");
}
