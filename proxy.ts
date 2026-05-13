// proxy.ts
import { NextResponse, type NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';

const PROTECTED = ['/library'];
const JWT_SECRET = process.env.JWT_SECRET;
const COOKIE_NAME = 'ideacraft_session';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED.some((p) => pathname.startsWith(p));
  if (!isProtected) return NextResponse.next({ request });

  if (!JWT_SECRET) {
    return NextResponse.next({ request });
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/login';
    redirectUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  try {
    jwt.verify(token, JWT_SECRET);
  } catch {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/login';
    redirectUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  return NextResponse.next({ request });
}

export const config = {
  matcher: ['/((?!_next/|favicon.ico|api).*)'],
};
