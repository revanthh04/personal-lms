import {NextRequest,NextResponse} from 'next/server';
export function middleware(request:NextRequest){
  if(['GET','HEAD','OPTIONS'].includes(request.method))return NextResponse.next();
  const origin=request.headers.get('origin');
  const local=request.headers.get('host')||'';
  const expected=process.env.AUTH_ORIGIN||(/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(local)?'http://'+local:'');
  if(!expected || origin!==expected)return new NextResponse('Origin check failed',{status:403});
  return NextResponse.next();
}
export const config={matcher:['/((?!_next/static|_next/image|favicon.ico).*)']};
