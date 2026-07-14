import { NextRequest, NextResponse } from "next/server";

const isProduction = process.env.NODE_ENV === "production";

function getConfiguredCredentials() {
  const username = process.env.RETAIL_OS_BASIC_AUTH_USER?.trim();
  const password = process.env.RETAIL_OS_BASIC_AUTH_PASSWORD?.trim();

  if (!username || !password) {
    return null;
  }

  return { username, password };
}

function unauthorized(message = "Authentication required.") {
  return new NextResponse(message, {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="Retail Event OS"'
    }
  });
}

function decodeBasicCredentials(header: string | null) {
  if (!header?.startsWith("Basic ")) {
    return null;
  }

  try {
    const decoded = atob(header.slice("Basic ".length));
    const separatorIndex = decoded.indexOf(":");

    if (separatorIndex === -1) {
      return null;
    }

    return {
      username: decoded.slice(0, separatorIndex),
      password: decoded.slice(separatorIndex + 1)
    };
  } catch {
    return null;
  }
}

function credentialsMatch(
  provided: { username: string; password: string } | null,
  expected: { username: string; password: string }
) {
  return provided?.username === expected.username && provided.password === expected.password;
}

export function middleware(request: NextRequest) {
  const credentials = getConfiguredCredentials();

  if (!credentials) {
    return isProduction ? unauthorized("Retail Event OS authentication is not configured.") : NextResponse.next();
  }

  const providedCredentials = decodeBasicCredentials(request.headers.get("authorization"));

  if (!credentialsMatch(providedCredentials, credentials)) {
    return unauthorized();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};
